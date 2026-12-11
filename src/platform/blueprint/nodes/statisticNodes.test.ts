import { describe, expect, it } from "vitest";
import type { NodeKind } from "../NodeKind";
import type { StraightLine } from "../StraightLine";
import type { Table } from "../Table";
import { correlationNode } from "./correlationNode";
import { histogramNode } from "./histogramNode";
import { numericPairs } from "./numericPairs";
import { summaryNode } from "./summaryNode";
import { trendNode } from "./trendNode";

const ran = (kind: NodeKind, inputs: Record<string, unknown>) => kind.run(inputs, { read: () => "" });

const nights: Table = {
  columns: [
    { name: "year", kind: "number", key: true },
    { name: "days", kind: "number", unit: "nights" },
    { name: "rain", kind: "number" },
  ],
  rows: [
    { year: 2000, days: 10, rain: 400 },
    { year: 2001, days: 12, rain: 380 },
    { year: 2002, days: 15, rain: 370 },
    { year: 2003, days: null, rain: 300 },
    { year: 2004, days: 18, rain: 360 },
  ],
  credits: [{ said: "Meteocat." }],
};

describe("only the rows where two columns both hold a number", () => {
  it("pairs them up, leaving out any row where either holds nothing", () => {
    expect(numericPairs(nights, "year", "days")).toMatchObject({ xs: [2000, 2001, 2002, 2004], ys: [10, 12, 15, 18] });
  });
});

describe("a column summed up", () => {
  it("gives each figure as a number to wire on, and all of them as a table", () => {
    const { outputs, said } = ran(summaryNode, { table: nights, column: "days" });
    expect(outputs).toMatchObject({ mean: 13.75, median: 13.5, lowest: 10, highest: 18, count: 4 });
    expect((outputs?.["table"] as Table).rows[0]).toEqual({ figure: "mean", days: 13.75 });
    expect(said).toBe("mean 13.75 nights of 4");
  });
});

describe("a correlation", () => {
  it("is r over the rows that have both, with the line fitted through them", () => {
    const { outputs, said, settled } = ran(correlationNode, { table: nights, x: "year", y: "days", of: "values" });
    expect(outputs?.["r"]).toBeCloseTo(0.9898, 3);
    expect(outputs?.["n"]).toBe(4);
    expect(said).toBe("r = 0.99 over 4 rows");
    expect(settled).toEqual({ x: "year", y: "days" });
  });

  it("left to choose its columns, takes what was measured, not the year that says which row a row is", () => {
    expect(ran(correlationNode, { table: nights, of: "values" }).settled).toEqual({ x: "days", y: "rain" });
  });

  it("of the ranks, asks only whether more goes with more", () => {
    expect(ran(correlationNode, { table: nights, x: "year", y: "days", of: "ranks" }).outputs?.["r"]).toBe(1);
  });

  it("refuses to say anything of too few rows, or of a column that never moves", () => {
    const two: Table = { ...nights, rows: nights.rows.slice(0, 2) };
    expect(() => ran(correlationNode, { table: two, x: "year", y: "days", of: "values" })).toThrow("only 2 rows have both year and days");
    const flat: Table = { ...nights, rows: nights.rows.map((row) => ({ ...row, rain: 1 })) };
    expect(() => ran(correlationNode, { table: flat, x: "year", y: "rain", of: "values" })).toThrow("rain never changes, so nothing can go with it");
  });
});

describe("a trend", () => {
  it("goes along the years when the table has them, and says how much a decade", () => {
    const { outputs, said } = ran(trendNode, { table: nights, y: "days" });
    expect(outputs?.["slope"]).toBeCloseTo(2.0286, 3);
    expect(outputs?.["per-ten"]).toBeCloseTo(20.29, 1);
    expect(said).toBe("+20.29 nights a decade");
    const uncounted: Table = { ...nights, columns: nights.columns.map(({ unit: _, ...column }) => column) };
    expect(ran(trendNode, { table: uncounted, y: "days" }).said, "by the name of its column, as a picture of it says it").toBe("+20.29 days a decade");
  });

  it("left to choose what it goes along, goes along the years, though another number comes before them", () => {
    const monthFirst: Table = { ...nights, columns: [{ name: "month", kind: "number", key: true }, ...nights.columns], rows: nights.rows.map((row) => ({ month: 7, ...row })) };
    expect(ran(trendNode, { table: monthFirst, y: "days" }).settled).toEqual({ x: "year", y: "days" });
  });

  it("left to choose what it fits, takes what was measured, though a month that says which row a row is comes before it", () => {
    const monthly: Table = {
      columns: [{ name: "year", kind: "number", key: true }, { name: "month", kind: "number", key: true }, { name: "days", kind: "number", unit: "nights" }],
      rows: nights.rows.map(({ rain: _, ...row }) => ({ ...row, month: 7 })),
    };
    expect(ran(trendNode, { table: monthly }).settled).toEqual({ x: "year", y: "days" });
  });

  it("gives the straight line it fitted, of what along what, from the first x it was fitted through to the last, to be drawn over a picture of the same columns", () => {
    const line = ran(trendNode, { table: nights, y: "days" }).outputs?.["line"] as StraightLine;
    expect(line).toMatchObject({ x: "year", y: "days", unit: "nights", from: 2000, to: 2004 });
    expect(line.slope).toBeCloseTo(2.0286, 3);
    expect(line.intercept + line.slope * 2001.75, "through the mean of the years and the mean of the nights").toBeCloseTo(13.75, 6);
    expect(trendNode.outputs.map((output) => [output.name, output.type])).toContainEqual(["line", "line"]);
  });

  it("says how each of its figures is read as a change, so that whatever shows one can say what it is for and which way it goes", () => {
    expect(ran(trendNode, { table: nights, y: "days" }).changes).toEqual({
      "per-ten": { per: "a decade", over: "each decade" },
      slope: { per: "a year", over: "each year" },
      change: { per: "from 2000 to 2004", over: "in 2004 than in 2000" },
    });
    expect(ran(trendNode, { table: nights, x: "rain", y: "days" }).changes?.["per-ten"]).toEqual({ per: "for each ten of rain", over: "as rain rises" });
  });

  /** Anna's trend, its filter keeping no year, said it needed at least two different years with a tn, a column's code said as a thing to have. */
  it("refuses to fit a line through fewer than two different years, saying what it needs and how many it has", () => {
    expect(() => ran(trendNode, { table: { ...nights, rows: [] }, y: "days" })).toThrow(/^a trend needs days for at least two different years, and has none$/);
    expect(() => ran(trendNode, { table: { ...nights, rows: nights.rows.slice(1, 2) }, y: "days" })).toThrow(/^a trend needs days for at least two different years, and has only 2001$/);
    expect(() => ran(trendNode, { table: { ...nights, rows: nights.rows.slice(2, 4) }, y: "days" }), "a year with no days is none").toThrow(/^a trend needs days for at least two different years, and has only 2002$/);
  });
});

describe("a histogram", () => {
  it("cuts the range into bins with round edges, and counts the values in each, the last bin holding its top edge", () => {
    const table = ran(histogramNode, { table: nights, column: "rain", bins: 4 }).outputs?.["table"] as Table;
    expect(table.rows).toEqual([
      { from: 300, to: 325, count: 1 },
      { from: 325, to: 350, count: 0 },
      { from: 350, to: 375, count: 2 },
      { from: 375, to: 400, count: 2 },
    ]);
  });

  it("left to choose its column, counts what was measured; says each bin by its edges, which tell the rows apart, in what was counted, and whose numbers they are", () => {
    const { outputs, settled } = ran(histogramNode, { table: nights, bins: 4 });
    expect(settled).toEqual({ column: "days" });
    const table = outputs?.["table"] as Table;
    expect(table.columns).toEqual([{ name: "from", kind: "number", key: true, unit: "nights" }, { name: "to", kind: "number", key: true }, { name: "count", kind: "number" }]);
    expect(table.credits).toEqual([{ said: "Meteocat." }]);
  });
});
