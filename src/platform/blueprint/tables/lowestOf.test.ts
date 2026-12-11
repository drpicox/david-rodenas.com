import { describe, expect, it } from "vitest";
import { lowestOf } from "./lowestOf";
import type { Table } from "../Table";

const years: Table = {
  columns: [{ name: "year", kind: "number", key: true }, { name: "station", kind: "text" }],
  rows: [{ year: 2009, station: "WU" }, { year: null, station: "X4" }, { year: 2007, station: "D5" }, { year: 2008, station: "WU" }],
};

describe("the lowest number of a column", () => {
  it("is the lowest of those it holds, wherever it stands, passing over rows that hold none", () => {
    expect(lowestOf(years, "year")).toBe(2007);
  });

  it("is none where the column holds no number, or the table no row", () => {
    expect([lowestOf(years, "station"), lowestOf({ ...years, rows: [] }, "year")]).toEqual([undefined, undefined]);
  });

  it("goes through more rows than a call can be handed at once", () => {
    const hours: Table = { columns: [{ name: "no2", kind: "number" }], rows: Array.from({ length: 200_000 }, (_, at) => ({ no2: 200_000 - at })) };
    expect(lowestOf(hours, "no2")).toBe(1);
  });
});
