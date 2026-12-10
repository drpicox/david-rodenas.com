import type { PlacedNode } from "./Blueprint";
import type { Evaluation } from "./Evaluation";
import type { Kit } from "./kitOf";
import type { Choice, Editor, InputPin } from "./NodeKind";
import { numberSaid } from "./numberSaid";
import { ROW_TESTS } from "./ROW_TESTS";
import type { Cell, Column, Table } from "./Table";

/** Two of a list, a stretch from the one to the other: what a filter asks for when it keeps the rows between two values, written as the two, with a space between. */
interface Span {
  readonly kind: "span";
  readonly choices: readonly Choice[];
}

/**
 * How an input is written by hand, once nothing is left to find out. A
 * column becomes a choice among the columns the node was handed, and a
 * value of one a choice, a stretch, a range, or words — with, where the data
 * says more than the kind could, what it says: where the column's numbers
 * run, for whoever points at it.
 */
export type Resolved = (Exclude<Editor, { readonly kind: "column" } | { readonly kind: "values" }> | Span) & { readonly hint?: string };

/** No more values than this are offered as a list: more, and a range or words are written instead. */
const MOST_VALUES = 40;
/** The tests that compare a number with one value: on the board, a range to slide along. */
const COMPARING = new Set(["below", "at-most", "above", "at-least"]);

const held = (cell: Cell | undefined): cell is number | string => cell !== null && cell !== undefined && cell !== "";

/** The table an input of a node was handed, whatever came along the wire: a graph is the table of its files. */
function tableHanded(node: PlacedNode, of: string, kit: Kit, evaluation: Evaluation | undefined): Table | undefined {
  const result = evaluation?.get(node.id);
  if (result?.state !== "done" && result?.state !== "failed") return undefined;
  const pin = kit.kinds.get(node.kind)?.inputs.find((input) => input.name === of);
  const value = result.inputs[of];
  if (!pin || value === undefined) return undefined;
  return (pin.type === "table" ? value : kit.types.get(pin.type)?.becomes?.["table"]?.(value)) as Table | undefined;
}

/** Where a column's numbers run, said as a reader would ask it: the years here run from 2007 to 2025. A column that names its rows is counted in them; any other, in its values and its unit. */
function rangeSaid(column: Column, low: number, high: number): string {
  const what = column.key ? `the ${column.name}s` : `the values of ${column.name}`;
  return `${what} here run from ${numberSaid(low)} to ${numberSaid(high)}${column.unit ? ` ${column.unit}` : ""}`;
}

/** The lowest and the highest of some numbers, gone through once: a year of hours is more numbers than a call can be handed. */
function rangeOf(numbers: readonly number[]): { readonly low: number; readonly high: number } | undefined {
  if (numbers.length === 0) return undefined;
  let [low, high] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
  for (const each of numbers) [low, high] = [Math.min(low, each), Math.max(high, each)];
  return { low, high };
}

/**
 * One value of a column, as a filter asks for it, worked out from the
 * column the node was handed and the test it puts it to. In the node, where
 * the column has few enough values to list, it is one of them where the test
 * asks for one, and two, a stretch, where it asks for the rows between two —
 * so the years offered are the years there are, and a year before the first
 * is never written by mistake; with more, a number in its range, or words.
 * What is written there already stays among them, in its place. On the
 * board a dial keeps its slider wherever numbers are compared, however few:
 * turned, it moves along them. Where the column's numbers run is said with
 * it, in the node.
 */
function valuesEditor(node: PlacedNode, pin: string, editor: Extract<Editor, { kind: "values" }>, kit: Kit, evaluation: Evaluation | undefined, at: "node" | "board"): Resolved {
  const table = tableHanded(node, editor.of, kit, evaluation);
  const result = evaluation?.get(node.id);
  const kind = kit.kinds.get(node.kind);
  const named = node.values[editor.column] ?? (result?.state === "done" ? result.settled[editor.column] : undefined);
  const column = table?.columns.find((each) => each.name === named);
  const test = String(node.values[editor.test] ?? kind?.inputs.find((input) => input.name === editor.test)?.initial ?? "");
  if (!table || !column) return { kind: "text" };
  const cells = table.rows.map((row) => row[column.name]).filter(held);
  const range = column.kind === "number" ? rangeOf(cells as number[]) : undefined;
  const numberEditor = (): Resolved => (range === undefined ? { kind: "number" } : { kind: "number", min: Math.floor(range.low), max: Math.ceil(range.high), step: (cells as number[]).every(Number.isInteger) ? 1 : Number(((range.high - range.low) / 100).toPrecision(1)) || 1 });
  const distinct = [...new Set(cells.map(String))];
  const asks = ROW_TESTS[test]?.asks;
  const listable = distinct.length > 0 && distinct.length <= MOST_VALUES;
  if (at === "board") {
    if (COMPARING.has(test) && column.kind === "number") return numberEditor();
    if (asks === "one" && !COMPARING.has(test) && listable) return { kind: "choice", choices: listed(distinct) };
    return { kind: "text" };
  }
  const hint = range === undefined ? {} : { hint: rangeSaid(column, range.low, range.high) };
  // One value is written whole — a station's name has spaces in it — and the two ends of a stretch apart, as the test reads them.
  const written = String(node.values[pin] ?? "").trim();
  if (asks === "one" && listable) return { kind: "choice", choices: listed(written === "" ? distinct : [...distinct, written]), ...hint };
  if (asks === "two" && listable) return { kind: "span", choices: listed([...distinct, ...written.split(/[\s,]+/).filter(Boolean)]), ...hint };
  if (COMPARING.has(test) && column.kind === "number") return { ...numberEditor(), ...hint };
  return { kind: "text", ...hint };
}

/** Values as a list offers them, once each, in the order a person counts them: 2 before 10, and words as a dictionary has them. */
function listed(values: readonly string[]): Choice[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((value) => ({ value, label: value }));
}

/**
 * How one input of one node is written by hand, worked out: a range read
 * from the data where it depends on it, the columns of the table the node was
 * handed where it is a column, the values of one where a filter asks for one
 * — or, where that is not known yet, whatever is written there already. An
 * input with nothing to say how is written as words, a number, or yes and no,
 * as its type takes. A dial on the board is turned the way the input it is
 * wired into is written, except that where a filter compares numbers it
 * slides along them.
 */
export function resolvedEditor(node: PlacedNode, pin: InputPin, kit: Kit, read: (path: string) => string, evaluation?: Evaluation, at: "node" | "board" = "node"): Resolved {
  let editor: Editor | undefined;
  try {
    editor = typeof pin.editor === "function" ? pin.editor(read) : pin.editor;
  } catch {
    editor = undefined;
  }
  if (editor?.kind === "values") return valuesEditor(node, pin.name, editor, kit, evaluation, at);
  if (editor?.kind === "column") {
    const table = tableHanded(node, editor.of, kit, evaluation);
    const columns = (table?.columns ?? []).filter((column) => !editor.numeric || column.kind === "number");
    const written = node.values[pin.name];
    const choices: Choice[] = columns.map((column) => ({ value: column.name, label: column.name }));
    if (typeof written === "string" && !choices.some((choice) => choice.value === written)) choices.push({ value: written, label: written });
    return { kind: "choice", choices };
  }
  if (editor) return editor;
  if (pin.type === "number") return { kind: "number" };
  if (pin.type === "flag") return { kind: "flag" };
  return { kind: "text" };
}
