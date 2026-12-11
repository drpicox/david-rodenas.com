import type { Done } from "../../../platform/blueprint/Evaluation";
import { footOf } from "../../../platform/blueprint/run/footOf";
import { holdsOf } from "../../../platform/blueprint/sentences/holdsOf";
import { rowTestOf } from "../../../platform/blueprint/tables/rowTestOf";
import { type SentencePart, sentenceOf } from "../../../platform/blueprint/sentences/sentenceOf";
import { sentenceTemplateOf } from "../../../platform/blueprint/sentences/sentenceTemplateOf";
import { knownAs } from "./knownAs";
import { resultOf } from "./resultOf";
import type { Step } from "../stepsOf";
import { trendPreview } from "./trendPreview";

/** What a step's sentence and the line under it are read from, as `holdsOf` reads it: the blueprint open, its kit, its last run, and how a file is read. */
type Read = Parameters<typeof holdsOf>;

/** What a list says of one step: its sentence, what it gave or why not, whether that is trouble to mend, and a picture of what it worked out. */
export interface StepSaid {
  readonly parts: readonly SentencePart[];
  readonly gave: string;
  readonly trouble: boolean;
  /** A trend's dots and its line; nothing yet, before it has ever answered, where the room it will take is kept. */
  readonly picture?: string;
  /** Whether the picture is the last one it drew, kept while it cannot answer anew: a file on its way, a step before it that cannot answer. */
  readonly stale?: boolean;
}

/** Words as a line under a step says them: a capital first, and a stop at the end. */
const sentence = (words: string) => (words === "" ? "" : `${words[0]?.toUpperCase()}${words.slice(1)}${/[.!?…]$/.test(words) ? "" : "."}`);

/** Whether what a step was handed is a table, whose rows a picture of it can draw. */
const isTable = (value: unknown): value is Parameters<typeof trendPreview>[0] => typeof value === "object" && value !== null && "columns" in value && "rows" in value;

/** A trend's dots and its line, drawn from a run of it: on the very rows it was handed, along the columns it settled on. */
function trendDrawn(done: Done): string | undefined {
  const [table, x, y] = [done.inputs["table"], done.inputs["x"] ?? done.settled["x"], done.inputs["y"] ?? done.settled["y"]];
  return isTable(table) && typeof x === "string" && typeof y === "string" ? trendPreview(table, x, y).picture.html : undefined;
}

/**
 * The inputs of a step its last run asked nothing of: the value of a
 * filter whose test asks for none — has a value, is empty — which no run
 * reads, so that a sentence neither says one written there nor offers a
 * box to write one in.
 */
function unaskedOf(kind: NonNullable<ReturnType<Read[2]["kinds"]["get"]>>, result: ReturnType<Read[3]["get"]>): ReadonlySet<string> {
  if (result?.state !== "done" && result?.state !== "failed") return new Set();
  return new Set(kind.inputs.flatMap((pin) => (typeof pin.editor === "object" && pin.editor.kind === "values" && rowTestOf(result.inputs[pin.editor.test])?.asks === "nothing" ? [pin.name] : [])));
}

/**
 * One step of a list, said: its kind's sentence, each blank filled with what
 * it holds (`holdsOf`), and under it what it gave (`resultOf`) — with every
 * number of the board that shows a figure of it, by the picture's title and
 * as it says it — or, before it gives anything, why, as its foot says it on
 * the canvas: waiting for a file, held back by a step named as a reader
 * sees it, or what to choose. A trend draws its dots with the line it fits
 * through them (`trendPreview`), the line the words of an example promise,
 * on the very rows it was handed; and keeps the last it drew while it waits,
 * as the board keeps its last answer. What its run asked nothing of, the
 * value of a filter whose test asks for none, is no part of its sentence.
 *
 * @param pictures the board's pictures as the last run left them, by node: each one's title, and the figure it shows, as it says it
 */
export function stepSaidOf(step: Step, blueprint: Read[1], kit: Read[2], results: Read[3], read: Read[4], pictures: ReadonlyMap<string, { readonly title: string; readonly said?: string }>): StepSaid {
  const node = blueprint.nodes.find((each) => each.id === step.node);
  const kind = node && kit.kinds.get(node.kind);
  const result = results.get(step.node);
  const titleOf = (id: string) => {
    const named = blueprint.nodes.find((each) => each.id === id);
    return named?.title ?? kit.kinds.get(named?.kind ?? "")?.title ?? id;
  };
  if (!node || !kind) return { parts: [{ words: node?.title ?? node?.kind ?? step.node }], gave: sentence(footOf(result, node?.kind ?? step.node).said), trouble: true };
  const unasked = unaskedOf(kind, result);
  const nameOf = (id: string) => knownAs(blueprint, kit, id);
  const parts = sentenceOf(sentenceTemplateOf(kind, kit.types), holdsOf(node, blueprint, kit, results, read, nameOf)).filter((part) => !("run" in part && part.run.some((each) => "blank" in each && unasked.has(each.blank))));
  if (result?.state !== "done") {
    const foot = footOf(result, node.kind, result?.state === "blocked" ? nameOf(result.by) : undefined);
    const said = { parts, gave: sentence(foot.said), trouble: foot.trouble };
    if (node.kind !== "trend") return said;
    // Its last picture kept, faint, while it cannot answer anew, as the board keeps its last answer; before it has ever answered, the room it will take kept for it until a run says it cannot, while its first file comes too: a list does not jump as its answers come.
    const was = result && "was" in result && result.was && trendDrawn(result.was);
    if (was) return { ...said, picture: was, stale: true };
    const coming = result === undefined || result.state === "unknown" || result.state === "waiting" || (result.state === "blocked" && result.fetching !== undefined);
    return coming ? { ...said, picture: "" } : said;
  }
  const shown = step.shown.map((one) => {
    const picture = pictures.get(one.node);
    return { title: picture?.title ?? titleOf(one.node), from: one.from, ...(picture?.said !== undefined && { said: picture.said }) };
  });
  const gave = sentence(resultOf(kind, result, { title: node.title ?? kind.title, shown }));
  const picture = node.kind === "trend" ? trendDrawn(result) : undefined;
  return picture === undefined ? { parts, gave, trouble: false } : { parts, gave, trouble: false, picture };
}
