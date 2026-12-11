import { footOf } from "../../platform/blueprint/footOf";
import { rowTestOf } from "../../platform/blueprint/rowTestOf";
import { type SentencePart, sentenceOf } from "../../platform/blueprint/sentenceOf";
import { sentenceTemplateOf } from "../../platform/blueprint/sentenceTemplateOf";
import { holdsOf } from "./holdsOf";
import { resultOf } from "./resultOf";
import type { Step } from "./stepsOf";
import { trendPreview } from "./trendPreview";

/** What a step's sentence and the line under it are read from, as `holdsOf` reads it: the blueprint open, its kit, its last run, and how a file is read. */
type Read = Parameters<typeof holdsOf>;

/** What a list says of one step: its sentence, what it gave or why not, whether that is trouble to mend, and a picture of what it worked out. */
export interface StepSaid {
  readonly parts: readonly SentencePart[];
  readonly gave: string;
  readonly trouble: boolean;
  readonly picture?: string;
}

/** Words as a line under a step says them: a capital first, and a stop at the end. */
const sentence = (words: string) => (words === "" ? "" : `${words[0]?.toUpperCase()}${words.slice(1)}${/[.!?…]$/.test(words) ? "" : "."}`);

/** Whether what a step was handed is a table, whose rows a picture of it can draw. */
const isTable = (value: unknown): value is Parameters<typeof trendPreview>[0] => typeof value === "object" && value !== null && "columns" in value && "rows" in value;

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
 * on the very rows it was handed. What its run asked nothing of, the value
 * of a filter whose test asks for none, is no part of its sentence.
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
  const parts = sentenceOf(sentenceTemplateOf(kind, kit.types), holdsOf(node, blueprint, kit, results, read)).filter((part) => !("run" in part && part.run.some((each) => "blank" in each && unasked.has(each.blank))));
  if (result?.state !== "done") {
    const foot = footOf(result, node.kind, result?.state === "blocked" ? titleOf(result.by) : undefined);
    return { parts, gave: sentence(foot.said), trouble: foot.trouble };
  }
  const shown = step.shown.map((one) => {
    const picture = pictures.get(one.node);
    return { title: picture?.title ?? titleOf(one.node), from: one.from, ...(picture?.said !== undefined && { said: picture.said }) };
  });
  const gave = sentence(resultOf(kind, result, { title: node.title ?? kind.title, shown }));
  const [table, x, y] = [result.inputs["table"], result.inputs["x"] ?? result.settled["x"], result.inputs["y"] ?? result.settled["y"]];
  if (node.kind !== "trend" || !isTable(table) || typeof x !== "string" || typeof y !== "string") return { parts, gave, trouble: false };
  return { parts, gave, trouble: false, picture: trendPreview(table, x, y).picture.html };
}
