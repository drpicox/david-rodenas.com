import { flagOf } from "../flagOf";
import type { Literal } from "../NodeKind";
import { numberSaid } from "../numberSaid";
import { oneLine } from "../oneLine";
import type { Resolved } from "./resolvedEditor";

/** A value as the editor that sets it says it: a station by its name, a commit by its day, yes or no as a run hands it on, a stretch from one year to another, words in a field of one line on one. */
export function saidBy(editor: Resolved, value: Literal): string {
  if (editor.kind === "choice") return editor.choices.find((choice) => choice.value === String(value))?.label ?? String(value);
  if (editor.kind === "span") {
    const [low, high] = String(value).split(/[\s,]+/).filter(Boolean);
    return high === undefined ? (low === undefined ? "" : `from ${low}`) : `${low} to ${high}`;
  }
  if (editor.kind === "number") return editor.show ? editor.show(Number(value)) : numberSaid(Number(value));
  if (editor.kind === "flag") return flagOf(value) === true ? "yes" : "no";
  // A box of several lines keeps the lines it holds; a table is pasted into one.
  return (editor.lines ?? 1) > 1 || editor.pasted === true ? String(value) : oneLine(String(value));
}
