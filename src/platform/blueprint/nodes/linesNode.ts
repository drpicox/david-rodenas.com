import type { NodeKind } from "../NodeKind";
import { linePlot } from "../paint/linePlot";
import { pickColumn } from "../pickColumn";
import type { Table } from "../Table";
import { CAPTION } from "./CAPTION";
import { cellLabel } from "./cellLabel";
import { comesAgain } from "./comesAgain";
import { inOrderOf } from "./inOrderOf";
import { creditLines } from "./creditLines";
import { lineOver } from "./lineOver";
import { numericPairs } from "./numericPairs";

/** A line along a column of numbers — two, given another column — or one for each value of a column it is split by: NO2 by year, a line a station; and over them, where a trend's is handed it, the straight line fitted through them. */
export const linesNode: NodeKind = {
  name: "lines",
  title: "Lines",
  role: "paint",
  shelf: "Paint",
  summary: "A line of one column along another — and of a second, given one — or a line for each value of a third: NO2 by year, a line a station.",
  words: ["chart", "graph", "picture", "plot"],
  plain: { title: "Line chart" },
  sentence: "Draw a line of {y} along {x}[, and another of {and}][, one for each {split}][, with the fitted line from {line}][, captioned {caption}]",
  oneSeries: { unless: "split" },
  inputs: [
    { name: "table", label: "table", type: "table" },
    { name: "x", label: "along", type: "text", optional: true, editor: { kind: "column", of: "table", numeric: true } },
    { name: "y", label: "of", type: "text", optional: true, editor: { kind: "column", of: "table", numeric: true } },
    { name: "and", label: "and of", type: "text", optional: true, editor: { kind: "column", of: "table", numeric: true } },
    { name: "split", label: "a line for each", type: "text", optional: true, editor: { kind: "column", of: "table" } },
    { name: "line", label: "fitted line", type: "line", optional: true, hint: "what a trend fits through the same columns, drawn over the lines, with how much it changes beside it" },
    CAPTION.pin,
  ],
  outputs: [],
  run: (inputs) => {
    const table = inputs["table"] as Table;
    const x = pickColumn(table, inputs["x"] as string | undefined, "along", { numeric: true });
    const y = pickColumn(table, inputs["y"] as string | undefined, "of", { numeric: true, measured: true, besides: [x.name] });
    const split = inputs["split"] ? pickColumn(table, inputs["split"] as string, "a line for each") : undefined;
    const and = inputs["and"] && !split ? pickColumn(table, inputs["and"] as string, "and of", { numeric: true }) : undefined;
    const again = split ? undefined : comesAgain(table, x, numericPairs(table, x.name, y.name).rows);
    if (again) throw new Error(`each ${x.name} comes more than once: ${again.apart ? `choose one ${again.apart.name}, or a line for each ${again.apart.name}` : `group the rows by ${x.name} first`}`);
    const lineOf = (name: string, rows: Table["rows"], column: string) => {
      const { xs, ys } = numericPairs({ ...table, rows }, x.name, column);
      return { name, points: xs.map((px, at) => [px, ys[at] ?? 0] as const).sort((a, b) => a[0] - b[0]) };
    };
    const series = split
      ? inOrderOf(split, table.rows.map((row) => cellLabel(row[split.name]))).map((name) => lineOf(name, table.rows.filter((row) => cellLabel(row[split.name]) === name), y.name))
      : [lineOf(y.name, table.rows, y.name), ...(and ? [lineOf(and.name, table.rows, and.name)] : [])];
    const over = lineOver(inputs["line"], x, y, "lines");
    const ends = over && { from: [over.line.from, over.line.intercept + over.line.slope * over.line.from] as const, to: [over.line.to, over.line.intercept + over.line.slope * over.line.to] as const, said: over.said };
    // Two columns on one axis are named by the legend: the axis says only what they are counted in.
    const html = linePlot({ series, x: x.name, y: and ? (y.unit ?? "") : y.name, ...(y.unit && !and && { unit: y.unit }), ...(ends && { line: ends }) }).html;
    const caption = `${y.name}${and ? ` and ${and.name}` : ""} along ${x.name}${split ? `, a line for each ${split.name}` : ""}${over?.caption ?? ""}`;
    return { painting: CAPTION.under({ html, caption, credits: creditLines(table) }, inputs["caption"]), settled: { x: x.name, y: y.name } };
  },
};
