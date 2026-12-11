import { describe, expect, it } from "vitest";
import { rowsLeftOut } from "./rowsLeftOut";
import type { Table } from "../Table";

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

  it("are named by their table's keys together, when the finest first, as a date is written, or by its first column where it has none", () => {
    const seasons: Table = { columns: [{ name: "year", kind: "number", key: true }, { name: "season", kind: "text", key: true }, { name: "tn", kind: "number" }], rows: [{ year: 2025, season: "summer", tn: 22 }, { year: 2026, season: "summer", tn: null }] };
    expect(rowsLeftOut(seasons, { ...seasons, rows: seasons.rows.slice(0, 1) })).toEqual({ count: 1, named: ["summer 2026"] });
    const towns: Table = { columns: [{ name: "town", kind: "text" }, { name: "nights", kind: "number" }], rows: [{ town: "Badalona", nights: 1 }, { town: "Girona", nights: 2 }] };
    expect(rowsLeftOut(towns, { ...towns, rows: towns.rows.slice(1) })).toEqual({ count: 1, named: ["Badalona"] });
  });

  /** Under a step that keeps what was measured whole, 2026 6 summer was no month a reader knows. */
  it("are named, a month by its name, before its year, and its season unsaid, which the month says", () => {
    const months: Table = {
      columns: [{ name: "year", kind: "number", key: true }, { name: "month", kind: "number", key: true }, { name: "season", kind: "text", key: true }, { name: "tn", kind: "number" }],
      rows: [5, 6, 7, 8].map((month) => ({ year: 2026, month, season: month === 5 ? "spring" : "summer", tn: 20 })),
    };
    expect(rowsLeftOut(months, { ...months, rows: months.rows.slice(0, 1) })).toEqual({ count: 3, named: ["June 2026", "July 2026", "August 2026"] });
  });

  it("are named, an hour or a day as of what it is an hour or a day of, and any other number a key holds after the key's name", () => {
    const hours: Table = {
      columns: [{ name: "month", kind: "number", key: true }, { name: "season", kind: "text", key: true }, { name: "hour", kind: "number", key: true }, { name: "no2", kind: "number" }],
      rows: [{ month: 6, season: "summer", hour: 15, no2: 30 }, { month: 6, season: "summer", hour: 16, no2: 31 }],
    };
    expect(rowsLeftOut(hours, { ...hours, rows: hours.rows.slice(0, 1) })?.named).toEqual(["hour 16 of June"]);
    const days: Table = { columns: [{ name: "day", kind: "number", key: true }, { name: "year", kind: "number" }], rows: [{ day: 153, year: 2026 }, { day: 154, year: 2026 }] };
    expect(rowsLeftOut(days, { ...days, rows: days.rows.slice(0, 1) })?.named).toEqual(["day 154"]);
    const bins: Table = { columns: [{ name: "from", kind: "number", key: true }, { name: "to", kind: "number", key: true }, { name: "count", kind: "number" }], rows: [{ from: 0, to: 5, count: 3 }, { from: 5, to: 10, count: 2 }] };
    expect(rowsLeftOut(bins, { ...bins, rows: bins.rows.slice(1) })?.named).toEqual(["from 0 to 5"]);
  });

  it("are named by what they are about first, then by when they are", () => {
    const stations: Table = { columns: [{ name: "year", kind: "number", key: true }, { name: "month", kind: "number", key: true }, { name: "station", kind: "text", key: true }], rows: [{ year: 2026, month: 6, station: "Badalona" }, { year: 2026, month: 6, station: "Girona" }] };
    expect(rowsLeftOut(stations, { ...stations, rows: stations.rows.slice(1) })?.named).toEqual(["Badalona June 2026"]);
  });

  /** A table pasted by a reader names its columns as the reader wrote them. */
  it("are named by their keys however a reader wrote the keys' names", () => {
    const pasted: Table = { columns: [{ name: "Year", kind: "number", key: true }, { name: "MONTH", kind: "number", key: true }], rows: [{ Year: 2026, MONTH: 6 }, { Year: 2026, MONTH: 7 }] };
    expect(rowsLeftOut(pasted, { ...pasted, rows: pasted.rows.slice(1) })?.named).toEqual(["June 2026"]);
  });
});
