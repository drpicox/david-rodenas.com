import { describe, expect, it } from "vitest";
import { passesOn } from "./passesOn";
import type { Column, Table } from "./Table";

const year: Column = { name: "year", kind: "number", key: true };
const month: Column = { name: "month", kind: "number", key: true };
const tn: Column = { name: "tn", kind: "number", unit: "°C" };
const months: Table = {
  columns: [year, month, tn],
  rows: [
    { year: 2007, month: 7, tn: 21 },
    { year: 2008, month: 7, tn: 22 },
  ],
};

describe("what a step gives, set against what it was given", () => {
  it("passes a table on where it keeps every column of it: some of its rows, in another order, or more columns beside them", () => {
    expect(passesOn("table", months, { ...months, rows: months.rows.slice(1) })).toBe(true);
    expect(passesOn("table", months, { ...months, rows: [...months.rows].reverse() })).toBe(true);
    expect(passesOn("table", months, { columns: [...months.columns, { name: "tx", kind: "number" }], rows: months.rows })).toBe(true);
  });

  it("makes another table of it where a column is gone: a row a year, of a row a month", () => {
    expect(passesOn("table", months, { columns: [year, tn], rows: [{ year: 2007, tn: 21 }] })).toBe(false);
  });

  it("passes on whole anything but a table, which has no columns to lose; and nothing that is not there", () => {
    expect(passesOn("graph", { files: [] }, { files: [1] })).toBe(true);
    expect(passesOn("table", months, undefined)).toBe(false);
  });
});
