import { describe, expect, it } from "vitest";
import { rowsLeftOut } from "./rowsLeftOut";
import type { Table } from "./Table";

const years: Table = {
  columns: [
    { name: "year", kind: "number", key: true },
    { name: "nights", kind: "number" },
  ],
  rows: [2004, 2005, 2006, 2007, 2008, 2009].map((year) => ({ year, nights: year - 2000 })),
};
const kept = (test: (year: number) => boolean): Table => ({ ...years, rows: years.rows.filter((row) => test(Number(row["year"]))) });

/** What a filter left out of the rows it was handed, which the board says under a picture and a step says under itself. */
describe("the rows a step left out of the rows it was handed", () => {
  it("are named by their keys, a year, where three or fewer: what a reader can be told in a line", () => {
    expect(rowsLeftOut(years, kept((year) => year >= 2005))).toEqual({ count: 1, named: ["2004"] });
    expect(rowsLeftOut(years, kept((year) => year > 2004 && year < 2009))).toEqual({ count: 2, named: ["2004", "2009"] });
    expect(rowsLeftOut(years, kept((year) => year >= 2007))).toEqual({ count: 3, named: ["2004", "2005", "2006"] });
  });

  it("are counted, and not named, where more than a line can name, since naming only some would say that the rest were there", () => {
    expect(rowsLeftOut(years, kept((year) => year >= 2008))).toEqual({ count: 4 });
  });

  it("are none where the step gave back every row it was handed, in any order", () => {
    expect(rowsLeftOut(years, years)).toEqual({ count: 0 });
    expect(rowsLeftOut(years, { ...years, rows: [...years.rows].reverse() })).toEqual({ count: 0 });
  });

  it("are nothing to say of a step that made rows of its own, though they hold the same: it left none out, it made them anew", () => {
    expect(rowsLeftOut(years, { ...years, rows: years.rows.slice(1).map((row) => ({ ...row })) })).toBeUndefined();
  });

  it("are named by their table's keys together, or by its first column where it has none", () => {
    const months: Table = { columns: [{ name: "year", kind: "number", key: true }, { name: "season", kind: "text", key: true }, { name: "tn", kind: "number" }], rows: [{ year: 2025, season: "summer", tn: 22 }, { year: 2026, season: "summer", tn: null }] };
    expect(rowsLeftOut(months, { ...months, rows: months.rows.slice(0, 1) })).toEqual({ count: 1, named: ["2026 summer"] });
    const towns: Table = { columns: [{ name: "town", kind: "text" }, { name: "nights", kind: "number" }], rows: [{ town: "Badalona", nights: 1 }, { town: "Girona", nights: 2 }] };
    expect(rowsLeftOut(towns, { ...towns, rows: towns.rows.slice(1) })).toEqual({ count: 1, named: ["Badalona"] });
  });
});
