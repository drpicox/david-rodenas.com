import type { NodeKind } from "../NodeKind";
import { barPlot } from "../paint/barPlot";
import { pickColumn } from "../pickColumn";
import type { Table } from "../Table";
import { CAPTION } from "./CAPTION";
import { cellLabel } from "./cellLabel";
import { comesAgain } from "./comesAgain";
import { creditLines } from "./creditLines";
import { lineOver } from "./lineOver";

/** More bars than this are a smear, not a picture: group the rows, or keep the top ones, first. */
const MOST = 240;
const faint = (cell: unknown) => cell === 0 || cell === false || cell === "no" || cell === null;

/**
 * Whether a straight line drawn through the bars it was fitted through is
 * drawn straight: they stand side by side in order of what it runs along,
 * rising or falling, each as far on from the one before as the second is
 * from the first. Handed what each bar stands at, where the line goes
 * through it, and nothing where it does not. A bar stands a band from the
 * next whatever lies between them, so over bars in another order the line
 * would zigzag, and over a year missing between two it would bend.
 */
function inStep(through: readonly (number | null)[]): boolean {
  const drawn = through.flatMap((x, index) => (x === null ? [] : [{ x, index }]));
  const step = (drawn[1]?.x ?? 0) - (drawn[0]?.x ?? 0);
  return drawn.every((bar, at) => {
    const before = drawn[at - 1];
    return before === undefined || (bar.index === before.index + 1 && Math.abs(bar.x - before.x - step) <= Math.abs(step) * 1e-9);
  });
}

/** A bar a row, standing on zero, as tall as a column: nights a year, files a box; and over them, where a trend's is handed it and they stand in order of what it runs along, the straight line fitted through them. */
export const barsNode: NodeKind = {
  name: "bars",
  title: "Bars",
  role: "paint",
  shelf: "Paint",
  summary: "A bar a row, as tall as a column: the nights of each year, the files of each box.",
  words: ["chart", "graph", "picture", "plot"],
  plain: { title: "Bar chart" },
  sentence: "Draw a bar for each {x}, as tall as {y}[, faint unless {faded}][, with the fitted line from {line} where they stand one {x} after another][, captioned {caption}]",
  oneSeries: {},
  inputs: [
    { name: "table", label: "table", type: "table" },
    { name: "x", label: "x", type: "text", optional: true, editor: { kind: "column", of: "table" } },
    { name: "y", label: "height", type: "text", optional: true, editor: { kind: "column", of: "table", numeric: true } },
    { name: "faded", label: "faint unless", type: "text", optional: true, editor: { kind: "column", of: "table" }, hint: "a column that says no, or 0, for the rows to draw faint: a year not measured whole" },
    { name: "line", label: "fitted line", type: "line", optional: true, hint: "what a trend fits through the same columns, drawn over the bars, with how much it changes beside it" },
    CAPTION.pin,
  ],
  outputs: [],
  run: (inputs) => {
    const table = inputs["table"] as Table;
    const x = pickColumn(table, inputs["x"] as string | undefined, "x");
    const y = pickColumn(table, inputs["y"] as string | undefined, "height", { numeric: true, measured: true, besides: [x.name] });
    const again = comesAgain(table, x, table.rows);
    if (again) throw new Error(`each ${x.name} comes more than once: ${again.apart ? `choose one ${again.apart.name}` : `group the rows by ${x.name} first`}`);
    if (table.rows.length > MOST) throw new Error(`${table.rows.length} rows would be ${table.rows.length} bars: group them, or keep the top ones, first`);
    const faded = inputs["faded"] ? pickColumn(table, inputs["faded"] as string, "faint unless") : undefined;
    const over = lineOver(inputs["line"], x, y, "bars");
    // What each bar stands at, where the line was fitted through it, and nothing for the rest, of which it says nothing.
    const through = table.rows.map((row) => {
      const cell = row[x.name];
      return over && typeof cell === "number" && cell >= over.line.from && cell <= over.line.to ? cell : null;
    });
    const few = through.filter((cell) => cell !== null).length < 2;
    const drawn = over && !few && inStep(through) ? over : undefined;
    const html = barPlot({
      categories: table.rows.map((row) => cellLabel(row[x.name])),
      values: table.rows.map((row) => (typeof row[y.name] === "number" ? (row[y.name] as number) : null)),
      faded: table.rows.map((row) => (faded ? faint(row[faded.name]) : false)),
      x: x.name,
      y: y.name,
      ...(y.unit && { unit: y.unit }),
      ...(drawn && { line: { at: through.map((cell) => (cell === null ? null : drawn.line.intercept + drawn.line.slope * cell)), said: drawn.said } }),
    }).html;
    // A line left out is said to be, and why, so that a reader who put the bars in another order is not left to wonder where it went.
    const lined = drawn ? drawn.caption : !over ? "" : few ? `; ${over.fitted} stands over too few of them to be drawn` : `; ${over.fitted} is drawn only over bars in order of ${x.name}, none missing between them`;
    return { painting: CAPTION.under({ html, caption: `${y.name} by ${x.name}, ${table.rows.length} bars${lined}`, credits: creditLines(table) }, inputs["caption"]), settled: { x: x.name, y: y.name } };
  },
};
