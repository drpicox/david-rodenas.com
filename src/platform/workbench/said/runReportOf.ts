import type { Card } from "../cardsOf";
import type { WorkbenchSaid } from "./workbenchSaid";

/** The last edit: its words, as Undo names it, and whether it was done, taken back by Undo, or done again by Redo. */
export interface LastEdit {
  readonly said: string;
  readonly how: "done" | "undone" | "redone";
}

/** What the last edit did, as the board says it under its dials until the next one, and marks where it did it. */
export interface RunReport {
  /** The edit's words, as Undo names it: what the button beside the report takes back, or does again. */
  readonly edit: string;
  /** What was done, as a sentence. */
  readonly done: string;
  /** What that did to the pictures, in sentences; nothing, before the run, or where it ran nothing. */
  readonly answers: string;
  /** What the button beside it does: take the edit back, or do again what Undo took back. */
  readonly back: "undo" | "redo";
  /** The nodes whose answer it changed: marked where they stand, on the canvas or the schematic and on the board. */
  readonly changed: ReadonlySet<string>;
  /** What each figure it changed showed before, by its node, where it showed another number: said under it. */
  readonly was: ReadonlyMap<string, string>;
}

/** A figure as it is said under a picture: its number and what it is in. */
const figureSaid = ({ said, unit }: { readonly said: string; readonly unit?: string }) => (unit ? `${said} ${unit}` : said);
/** Whether a picture stood on the board before, to be set against what it is now: painted, kept greyed, or saying why not. */
const stood = (card: Card | undefined) => card !== undefined && (card.painting !== undefined || card.was !== undefined || card.problem !== undefined || card.held !== undefined || card.waiting === true);

/**
 * What the last edit did, said as a reader would want it said under the
 * dials they turned: what was done; then each figure it changed, as it is
 * now and as it was, in the board's order — the number a reader turned a
 * dial to see, though it stands out of sight further down the board — then
 * the other pictures it drew again, and those it left with no picture,
 * which say why where they stand; that a file is on its way, while one is;
 * or that the edit ran something and no picture changed. A picture new to
 * the board is not named: what was done names it. An edit that ran nothing
 * says only what was done, and its answers are heard only as they change.
 *
 * @param before the board as it stood before the edit, of the nodes there are now
 * @param changed the nodes whose answer the edit changed (`changedOf`)
 * @param ran whether the edit ran any node again
 */
export function runReportOf(edit: LastEdit, before: readonly Card[], after: readonly Card[], changed: ReadonlySet<string>, ran: boolean, phrases: WorkbenchSaid): RunReport {
  const { report } = phrases;
  const done = edit.how === "undone" ? report.undone(edit.said) : edit.how === "redone" ? report.redone(edit.said) : report.done(edit.said);
  const back = edit.how === "undone" ? "redo" : "undo";
  const then = new Map(before.map((card) => [card.node, card]));
  const named = after.filter((card) => changed.has(card.node) && !card.note && stood(then.get(card.node)));
  const was = new Map<string, string>();
  const figures = named.flatMap((card) => {
    const now = card.painting?.figure;
    if (!now) return [];
    const shown = then.get(card.node);
    const earlier = (shown?.painting ?? shown?.was)?.figure;
    if (earlier && earlier.said !== now.said) was.set(card.node, earlier.said);
    return [report.figure(card.title, figureSaid(now), was.get(card.node))];
  });
  const redrawn = named.filter((card) => card.painting && !card.painting.figure).map((card) => card.title);
  // Named, it is no picture waiting for a file: changedOf names none until its file has come.
  const stopped = named.filter((card) => !card.painting).map((card) => card.title);
  const waiting = after.some((card) => card.waiting);
  const said = [...figures, redrawn.length > 0 ? report.redrawn(redrawn) : "", stopped.length > 0 ? report.stopped(stopped) : "", waiting ? phrases.board.fetching : ""].filter(Boolean);
  const anyChanged = after.some((card) => changed.has(card.node));
  const answers = said.length > 0 ? said.join(" ") : ran && !anyChanged ? report.nothing : "";
  return { edit: edit.said, done, answers, back, changed, was };
}
