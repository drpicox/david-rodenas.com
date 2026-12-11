import type { Blueprint, PinRef, PlacedNode } from "../../../platform/blueprint/Blueprint";
import type { Evaluation } from "../../../platform/blueprint/Evaluation";
import { fits } from "../../../platform/blueprint/fits";
import type { Kit } from "../../../platform/blueprint/kitOf";
import { saidBy } from "../../../platform/blueprint/run/saidBy";
import { sentenceOf } from "../../../platform/blueprint/sentences/sentenceOf";
import { type Suggestion, suggestionsFor } from "../../../platform/blueprint/run/suggestionsFor";
import { kindsFor } from "../../../platform/workbench/kindsFor";

/** What a list of steps offers to put in after a step, in two groups that say what a choice does before it is made. */
export interface Chooser {
  /** Steps that change the rows on their way: what comes after uses them. */
  readonly change: readonly Suggestion[];
  /** Pictures and figures that look at them here: nothing after them changes. */
  readonly look: readonly Suggestion[];
}

/** What a reader has said of what they want, and which trials are on. */
export interface Asked {
  /** The words typed: filter, average, chart. */
  readonly words?: string;
  /** Whether a trial is on, for a kind that is on trial. */
  readonly isOn?: (flag: string) => boolean;
}

type Kind = NonNullable<ReturnType<Kit["kinds"]["get"]>>;

/** Whether an input says which column of its table a step is about, chosen from the table's own: what bars draw, what a filter keeps some of. */
const aboutAColumn = (pin: Kind["inputs"][number]) => typeof pin.editor === "object" && pin.editor.kind === "column";

/** The steps after it that read the output, and the input each reads it into. */
type Readers = readonly { readonly node: PlacedNode; readonly into: string }[];

/** Roles that change nothing after them, in the order they are offered: what it looks like, then what it measures. */
const LOOKS = ["paint", "statistic"];

/** What is still to be chosen, in a kind offered blank. */
const GAP = "…";

/** What a choice starts at, as a step put in says it: the most, of the most and the least; nothing, of an input that is no choice. */
function startOf(kind: Kind, blank: string): string | undefined {
  const pin = kind.inputs.find((each) => each.name === blank);
  return typeof pin?.editor === "object" && pin.editor.kind === "choice" && pin.initial !== undefined ? saidBy(pin.editor, pin.initial) : undefined;
}

/**
 * A kind offered with nothing chosen yet, by the first part of its sentence,
 * what is still to be chosen in it said as …, which says what the step does:
 * Sort the rows by…, Measure how nearly … and … go up and down together,
 * where cut at its first blank it would stop before it says it. Not a part
 * said only once something is chosen, nor what follows a comma or a colon
 * after the first thing to choose, which says how it does it. A choice the
 * words go on past is said as the step put in starts it, Keep the rows with
 * the most…, since said as … the words it holds would be lost in the … of
 * what follows it. By its title, where its sentence opens with what is to
 * be chosen, as a number's does, or it has none.
 */
function blankOf(kind: Kind, from: string, into: string): Suggestion {
  const parts = sentenceOf(kind.sentence ?? "", {}).flatMap((part) => ("run" in part ? [] : [part]));
  const first = parts.findIndex((part) => "blank" in part);
  // Up to a comma, a semicolon or a colon after the first thing to choose: what follows says how.
  const kept: typeof parts = [];
  for (const [at, part] of parts.entries()) {
    const words = "words" in part ? part.words : "";
    const how = first >= 0 && at > first ? words.search(/[,;:]/) : -1;
    kept.push(how < 0 ? part : { words: words.slice(0, how) });
    if (how >= 0) break;
  }
  // What the words end on, a choice too, is what is still to be chosen.
  const last = kept.reduce((found, part, at) => ("blank" in part || part.words.trim() !== "" ? at : found), -1);
  const said = kept.map((part, at) => ("words" in part ? part.words : ((at < last ? startOf(kind, part.blank) : undefined) ?? GAP))).join("");
  // Two things to choose side by side are said as one, and the last ends the words it follows: Keep the rows where…
  const label = said.replace(/…(\s+…)+/g, GAP).replace(/\s+…$/, GAP).trim();
  const opens = !label.includes(GAP) || label.slice(0, label.indexOf(GAP)).trim().includes(" ");
  return { label: label !== "" && opens ? label : `${kind.title}${GAP}`, kind: kind.name, from, into, values: {} };
}

/**
 * Whether a step that reads the output already does what an offer would:
 * of the same kind, reading it into the same input, and about no other
 * column than the offer, where both name one, as it ran — bars of the same
 * columns, a filter of the same column, whatever it keeps of it, which is
 * what a reader turns on the step itself. A join is offered only with a
 * table standing apart, which nothing after it can have joined yet.
 */
function doneBy(offer: Suggestion, readers: Readers, kit: Kit, evaluation: Evaluation): boolean {
  if (offer.also !== undefined) return false;
  const columns = (kit.kinds.get(offer.kind)?.inputs ?? []).filter(aboutAColumn).map((pin) => pin.name);
  return readers.some(({ node, into }) => {
    const result = evaluation.get(node.id);
    const holds = (pin: string) => node.values[pin] ?? (result?.state === "done" ? result.settled[pin] : undefined);
    const agrees = (pin: string) => offer.values[pin] === undefined || holds(pin) === undefined || String(holds(pin)) === String(offer.values[pin]);
    return node.kind === offer.kind && into === offer.into && columns.every(agrees);
  });
}

/** Whether a kind can stand with only the table it is put in after: a second table is chosen from what stands beside it, which the canvas offers as a join with it, and blank it would stand lacking it. */
const alone = (kind: Kind, kit: Kit) => kind.inputs.slice(1).every((pin) => pin.optional === true || pin.initial !== undefined || kit.types.get(pin.type)?.writable === true);

/**
 * Whether a step after it is already of a kind, reading it as that kind
 * reads what it works on, where the kind cannot be made about another
 * column, as a filter can: a figure shown twice shows the same, whether or
 * not the canvas, which offers eight things at most, offered it.
 */
const already = (kind: Kind, readers: Readers) => !kind.inputs.some(aboutAColumn) && readers.some(({ node, into }) => node.kind === kind.name && into === kind.inputs[0]?.name);

/**
 * What a list of steps offers to put in after a step's output: what is
 * likely next, as the canvas offers it (`suggestionsFor`), its columns
 * chosen, said of the column of numbers that is not the key; then every
 * other kind that takes what it gives as what it works on, blank, by the
 * first part of its sentence. In two groups, so that a reader knows what a
 * choice does before making it: steps that change the rows on their way,
 * which what comes after then uses, and pictures and figures, which change
 * nothing after them. Never what a step after it already does; nor a kind
 * that needs a second table, but with one beside it, nor one on trial while
 * its trial is off, nor a program, whose inputs are the settings it runs
 * with. With words typed, only the kinds they name, those they name most
 * surely first, a step that needs a second table among them.
 */
export function chooserOf(blueprint: Blueprint, kit: Kit, evaluation: Evaluation, after: PinRef, asked: Asked = {}): Chooser {
  const node = blueprint.nodes.find((each) => each.id === after.node);
  const output = kit.kinds.get(node?.kind ?? "")?.outputs.find((pin) => pin.name === after.pin);
  if (!node || !output || kit.kinds.get(node.kind)?.role === "dial") return { change: [], look: [] };
  const offerable = (kind: Kind | undefined): kind is Kind => kind !== undefined && ["step", ...LOOKS].includes(kind.role) && (kind.flag === undefined || asked.isOn?.(kind.flag) === true);
  const readers = blueprint.wires.filter((wire) => wire.from.node === after.node && wire.from.pin === after.pin).flatMap((wire) => blueprint.nodes.filter((each) => each.id === wire.to.node).map((reader) => ({ node: reader, into: wire.to.pin })));
  const likely = suggestionsFor(blueprint, after.node, kit, evaluation).filter((offer) => offer.from === after.pin && offerable(kit.kinds.get(offer.kind)));
  const suggested = likely.filter((offer) => !doneBy(offer, readers, kit, evaluation));
  // The kinds that take what it gives as what they work on, as a step put in after it is wired into its first input; not where that starts at a value of its own, a program's setting, which it runs with rather than works on.
  const takers = [...kit.kinds.values()].filter((kind) => offerable(kind) && kind.inputs[0] !== undefined && kind.inputs[0].initial === undefined && fits(kit, output.type, kind.inputs[0].type));
  const offersOf = (kind: Kind) => {
    const ofKind = suggested.filter((offer) => offer.kind === kind.name);
    return ofKind.length > 0 ? ofKind : [blankOf(kind, after.pin, kind.inputs[0]?.name ?? "")];
  };
  const named = asked.words?.trim() ? kindsFor(kit, asked.words).map((found) => found.kind.name) : undefined;
  const offers = named
    ? takers.filter((kind) => named.includes(kind.name) && !already(kind, readers)).sort((a, b) => named.indexOf(a.name) - named.indexOf(b.name)).flatMap(offersOf)
    : [...suggested, ...takers.filter((kind) => alone(kind, kit) && !suggested.some((offer) => offer.kind === kind.name) && !already(kind, readers)).sort((a, b) => LOOKS.indexOf(a.role) - LOOKS.indexOf(b.role)).flatMap(offersOf)];
  return { change: offers.filter((offer) => kit.kinds.get(offer.kind)?.role === "step"), look: offers.filter((offer) => kit.kinds.get(offer.kind)?.role !== "step") };
}
