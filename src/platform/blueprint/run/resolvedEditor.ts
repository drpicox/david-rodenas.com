import type { PlacedNode } from "../Blueprint";
import type { Evaluation } from "../Evaluation";
import type { Kit } from "../kitOf";
import type { Choice, Editor, InputPin } from "../NodeKind";
import { numberSaid } from "../numberSaid";
import { rowTestOf } from "../tables/rowTestOf";
import type { Cell, Column, Table } from "../Table";

/**
 * Two of a list, a stretch from the one to the other: what a filter asks for
 * when it keeps the rows between two values, written as the two, with a space
 * between. The list runs in the order the filter compares its values, so
 * that the two ends, written in the list's order, are a stretch that holds
 * rows, whichever was chosen first.
 */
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

const held = (cell: Cell | undefined): cell is number | string => cell !== null && cell !== undefined && cell !== "";

/** Whether what came is a table: its columns and its rows. */
const isTable = (value: unknown): value is Table => typeof value === "object" && value !== null && Array.isArray((value as Table).columns) && Array.isArray((value as Table).rows);

/**
 * The table an input of a node was handed, whatever came along the wire: a
 * graph is the table of its files. Only a table: words written where one is
 * wanted, which a run may have been handed in its place, are none, and a
 * column of them is asked for in vain.
 */
function tableHanded(node: PlacedNode, of: string, kit: Kit, evaluation: Evaluation | undefined): Table | undefined {
  const result = evaluation?.get(node.id);
  if (result?.state !== "done" && result?.state !== "failed") return undefined;
  const pin = kit.kinds.get(node.kind)?.inputs.find((input) => input.name === of);
  const value = result.inputs[of];
  if (!pin || value === undefined) return undefined;
  const table = pin.type === "table" ? value : kit.types.get(pin.type)?.becomes?.["table"]?.(value);
  return isTable(table) ? table : undefined;
}

/**
 * Where a column's numbers run, the numbers first, which a line with too
 * little room for the rest still shows: from 2007 to 2025, the values of
 * year here — of its values, since a column's name is no word to be made
 * plural: nights, from, tn.
 */
function rangeSaid(column: Column, low: number, high: number): string {
  return `from ${numberSaid(low)} to ${numberSaid(high)}${column.unit ? ` ${column.unit}` : ""}, the values of ${column.name} here`;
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
 * column the node was handed and what the test it puts it to asks for. In
 * the node, where the column has few enough values to list, it is one of
 * them where the test asks for one, or for an end where the rows it keeps
 * start or stop, and two, a stretch, where it asks for the rows between two —
 * so the years offered are the years there are, and a year before the first
 * is never written by mistake; with more, a number in its range, or words.
 * A measure that runs in fractions — a mean night, a temperature — is
 * compared with a number written, in its range, since a cut-off falls where
 * a reader puts it, between the values measured; and words with spaces in
 * them are never a stretch, whose two ends are read apart by the space
 * between them. What is written there already stays among them, in its
 * place. On the board, where a dial turns one value, it keeps its slider
 * wherever an end of numbers is asked for, however few: turned, it moves
 * along them; it is a list of a few wherever the value is one of them, to
 * be or not to be, or an end among words, as in the node, so that a dial
 * of the seasons stays a list of them whatever the filter asks of them;
 * and words otherwise, a stretch among them, which a dial cannot turn as
 * one. Where the column's numbers run is said with it, in the node.
 *
 * The column and the test are the ones the filter's last run took: the
 * column it settled on, which it may have taken for itself, and the test it
 * was handed — a dial's, where one on the board turns them, as the test put
 * on the board is written on the dial and on the filter no longer, and
 * never what was written on the filter before a wire was drawn over it,
 * which no run reads.
 */
function valuesEditor(node: PlacedNode, pin: string, editor: Extract<Editor, { kind: "values" }>, kit: Kit, evaluation: Evaluation | undefined, at: "node" | "board"): Resolved {
  const ran = evaluation?.get(node.id);
  if (ran?.state !== "done" && ran?.state !== "failed") return { kind: "text" };
  const table = tableHanded(node, editor.of, kit, evaluation);
  // A run that failed settled on nothing: the column it was handed still says where its numbers run.
  const named = ran.state === "done" ? ran.settled[editor.column] : ran.inputs[editor.column];
  const column = table?.columns.find((each) => each.name === named);
  if (!table || !column) return { kind: "text" };
  const cells = table.rows.map((row) => row[column.name]).filter(held);
  const numbers = column.kind === "number" ? (cells as number[]) : undefined;
  const range = numbers && rangeOf(numbers);
  const fractions = numbers?.some((number) => !Number.isInteger(number)) === true;
  const numberEditor = (): Resolved => (range === undefined ? { kind: "number" } : { kind: "number", min: Math.floor(range.low), max: Math.ceil(range.high), step: fractions ? Number(((range.high - range.low) / 100).toPrecision(1)) || 1 : 1 });
  const distinct = [...new Set(cells.map(String))];
  const asks = rowTestOf(ran.inputs[editor.test])?.asks;
  // An end of numbers: where the rows kept start or stop among them, which on the board slides along them.
  const comparing = asks === "end" && numbers !== undefined;
  const listable = distinct.length > 0 && distinct.length <= MOST_VALUES;
  const list = (values: readonly string[]) => listed(values, numbers !== undefined);
  if (at === "board") {
    if (comparing) return numberEditor();
    if ((asks === "one" || asks === "end") && listable) return { kind: "choice", choices: list(distinct) };
    return { kind: "text" };
  }
  const hint = range === undefined ? {} : { hint: rangeSaid(column, range.low, range.high) };
  // One value is written whole — a station's name has spaces in it — and the two ends of a stretch apart, as the test reads them.
  const written = String(node.values[pin] ?? "").trim();
  if (comparing && fractions) return { ...numberEditor(), ...hint };
  if ((asks === "one" || asks === "end") && listable) return { kind: "choice", choices: list(written === "" ? distinct : [...distinct, written]), ...hint };
  const spannable = !fractions && distinct.every((value) => !/[\s,]/.test(value));
  if (asks === "two" && listable && spannable) return { kind: "span", choices: list([...distinct, ...written.split(/[\s,]+/).filter(Boolean)]), ...hint };
  if (comparing) return { ...numberEditor(), ...hint };
  return { kind: "text", ...hint };
}

/**
 * Values as a list offers them, once each, in the order the filter compares
 * them, so that the rows between two of them are those listed between them:
 * numbers by how big they are, below zero as above it, each said as a
 * picture says it, a real minus sign and no more figures than matter, while
 * it is written as it was; and words as a dictionary has them. A value
 * written that is no number goes after the numbers, as it is.
 */
function listed(values: readonly string[], numeric: boolean): Choice[] {
  const numberOf = (value: string) => (numeric && Number.isFinite(Number(value)) ? Number(value) : undefined);
  const order = (a: string, b: string) => {
    const [x, y] = [numberOf(a), numberOf(b)];
    if (x !== undefined && y !== undefined) return x - y;
    return x !== undefined ? -1 : y !== undefined ? 1 : a.localeCompare(b);
  };
  return [...new Set(values)].sort(order).map((value) => {
    const number = numberOf(value);
    return { value, label: number === undefined ? value : numberSaid(number) };
  });
}

/**
 * How one input of one node is written by hand, worked out: a range read
 * from the data where it depends on it, the columns of the table the node was
 * handed where it is a column, the values of one where a filter asks for one
 * — or, where that is not known yet, whatever is written there already. An
 * input with nothing to say how is written as words, a number, or yes and no,
 * as its type takes. A dial on the board is turned the way the input it is
 * wired into is written, except a filter's value, which it turns one value
 * at a time: sliding along the column's numbers where it is an end of them,
 * a list of a few where it is one of them, and words otherwise.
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
