import type { NodeKind } from "../NodeKind";
import { barPlot } from "../paint/barPlot";
import { pickColumn } from "../pickColumn";
import type { Table } from "../Table";
import { cellLabel } from "./cellLabel";
import { comesAgain } from "./comesAgain";
import { creditLines } from "./creditLines";
import { lineOver } from "./lineOver";

/** More bars than this are a smear, not a picture: group the rows, or keep the top ones, first. */
const MOST = 240;
const faint = (cell: unknown) => cell === 0 || cell === false || cell === "no" || cell === null;

/** A bar a row, standing on zero, as tall as a column: nights a year, files a box; and over them, where a trend's is handed it, the straight line fitted through them. */
export const barsNode: NodeKind = {
  name: "bars",
  title: "Bars",
  role: "paint",
  shelf: "Paint",
  summary: "A bar a row, as tall as a column: the nights of each year, the files of each box.",
  words: ["chart", "graph", "picture", "plot"],
  plain: { title: "Bar chart" },
  sentence: "Draw a bar for each {x}, as tall as {y}[, faint unless {faded}][, with the fitted line from {line}]",
  oneSeries: {},
  inputs: [
    { name: "table", label: "table", type: "table" },
    { name: "x", label: "x", type: "text", optional: true, editor: { kind: "column", of: "table" } },
    { name: "y", label: "height", type: "text", optional: true, editor: { kind: "column", of: "table", numeric: true } },
    { name: "faded", label: "faint unless", type: "text", optional: true, editor: { kind: "column", of: "table" }, hint: "a column that says no, or 0, for the rows to draw faint: a year not measured whole" },
    { name: "line", label: "fitted line", type: "line", optional: true, hint: "what a trend fits through the same columns, drawn over the bars, with how much it changes each decade" },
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
    // Where the line stands at each bar it was fitted through, and nowhere else: of the rest it says nothing.
    const at = (cell: unknown) => (over && typeof cell === "number" && cell >= over.line.from && cell <= over.line.to ? over.line.intercept + over.line.slope * cell : null);
    const html = barPlot({
      categories: table.rows.map((row) => cellLabel(row[x.name])),
      values: table.rows.map((row) => (typeof row[y.name] === "number" ? (row[y.name] as number) : null)),
      faded: table.rows.map((row) => (faded ? faint(row[faded.name]) : false)),
      x: x.name,
      y: y.name,
      ...(y.unit && { unit: y.unit }),
      ...(over && { line: { at: table.rows.map((row) => at(row[x.name])), said: over.said } }),
    }).html;
    return { painting: { html, caption: `${y.name} by ${x.name}, ${table.rows.length} bars${over?.caption ?? ""}`, credits: creditLines(table) }, settled: { x: x.name, y: y.name } };
  },
};
