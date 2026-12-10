import { describe, expect, it } from "vitest";
import type { Table } from "../Table";
import { comesAgain } from "./comesAgain";

const years: Table = {
  columns: [
    { name: "station", kind: "text", key: true },
    { name: "year", kind: "number", key: true },
    { name: "kind", kind: "text", key: true },
    { name: "days", kind: "number" },
  ],
  rows: [
    { station: "WU", year: 2024, kind: "torrid", days: 1 },
    { station: "WU", year: 2025, kind: "torrid", days: 2 },
    { station: "X4", year: 2024, kind: "torrid", days: 3 },
  ],
};
const year = years.columns[1]!;

describe("an x that comes again in a picture of one series", () => {
  it("is nothing where each x comes once", () => {
    expect(comesAgain(years, year, years.rows.slice(0, 2))).toBeUndefined();
  });

  it("is told apart by the first key that differs among the rows, not one that holds the same value throughout", () => {
    expect(comesAgain(years, year, years.rows)).toEqual({ apart: years.columns[0] });
  });

  it("is told apart by nothing, where no key differs", () => {
    const loose: Table = { ...years, columns: years.columns.map((column) => ({ ...column, key: column.name === "year" })) };
    expect(comesAgain(loose, year, loose.rows)).toEqual({});
  });
});
