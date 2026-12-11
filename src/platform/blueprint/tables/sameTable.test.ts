import { describe, expect, it } from "vitest";
import { sameTable } from "./sameTable";
import type { Column, Table } from "../Table";

const year: Column = { name: "year", kind: "number", key: true };
const tn: Column = { name: "tn", kind: "number", unit: "°C" };
const months: Table = {
  columns: [year, tn],
  rows: [
    { year: 2007, tn: 21 },
    { year: 2008, tn: 22 },
  ],
  credits: [{ said: "Meteocat", refreshed: "2026-12-01" }],
};

describe("two tables set side by side", () => {
  it("are one to whatever reads them where they hold the same rows, cell for cell, in the same order, under the same columns and credits, whether or not they are the very same rows", () => {
    expect(sameTable(months, months)).toBe(true);
    expect(sameTable(months, { ...months, rows: months.rows.filter(() => true) })).toBe(true);
    expect(sameTable(months, { columns: [{ ...year }, { ...tn }], rows: months.rows.map((row) => ({ ...row })), credits: [{ ...months.credits![0]! }] })).toBe(true);
    expect(sameTable({ ...months, credits: undefined }, { ...months, credits: [] }), "no credits, said or not").toBe(true);
  });

  it("are two where a row is gone, or another, or the rows come in another order: a picture after either draws another thing", () => {
    expect(sameTable(months, { ...months, rows: months.rows.slice(1) })).toBe(false);
    expect(sameTable(months, { ...months, rows: [...months.rows].reverse() })).toBe(false);
    expect(sameTable(months, { ...months, rows: [months.rows[0]!, { year: 2008, tn: 22.5 }] })).toBe(false);
    expect(sameTable(months, { ...months, rows: [months.rows[0]!, { year: 2008, tn: null }] }), "nothing measured, where something was").toBe(false);
  });

  it("are two where a column is gone, or another is beside them, or one is said otherwise: what it is, its unit, whether it says which row a row is", () => {
    expect(sameTable(months, { ...months, columns: [year] })).toBe(false);
    expect(sameTable(months, { ...months, columns: [year, tn, { name: "tx", kind: "number" }], rows: months.rows.map((row) => ({ ...row, tx: 30 })) })).toBe(false);
    expect(sameTable(months, { ...months, columns: [year, { ...tn, unit: "K" }] })).toBe(false);
    expect(sameTable(months, { ...months, columns: [{ ...year, key: false }, tn] })).toBe(false);
    expect(sameTable(months, { ...months, columns: [tn, year] }), "the same columns, in another order").toBe(false);
  });

  it("are two where they are credited to someone else, as a table joined to another is: said under every picture made of it", () => {
    expect(sameTable(months, { ...months, credits: [...months.credits!, { said: "AQ" }] })).toBe(false);
    expect(sameTable(months, { ...months, credits: [{ said: "Meteocat", refreshed: "2026-12-02" }] })).toBe(false);
  });
});
