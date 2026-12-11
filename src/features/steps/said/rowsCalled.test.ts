import { describe, expect, it } from "vitest";
import type { Column, Row, Table } from "../../../platform/blueprint/Table";
import { rowsCalled } from "./rowsCalled";

const key = (name: string, kind: Column["kind"] = "number"): Column => ({ name, kind, key: true });
const table = (columns: readonly Column[], rows: readonly Row[]): Table => ({ columns: [...columns, { name: "value", kind: "number" }], rows });

describe("what a table's rows are called", () => {
  it("is what its one key that holds more than one value names: years, stations, files, commits", () => {
    expect(rowsCalled(table([key("year")], [{ year: 2024 }, { year: 2025 }]))).toEqual({ one: "year", many: "years" });
    expect(rowsCalled(table([key("station", "text")], [{ station: "WU" }, { station: "X4" }]))).toEqual({ one: "station", many: "stations" });
    expect(rowsCalled(table([key("commit")], [{ commit: 1 }, { commit: 2 }]))).toEqual({ one: "commit", many: "commits" });
  });

  it("is, of a station's years, years: a key that holds one value names no row", () => {
    expect(rowsCalled(table([key("station", "text"), key("year")], [{ station: "WU", year: 2024 }, { station: "WU", year: 2025 }]))).toEqual({ one: "year", many: "years" });
  });

  it("is the finest of the times that vary, where only times do: the months of years and seasons, the hours of months", () => {
    expect(rowsCalled(table([key("year"), key("month"), key("season", "text")], [{ year: 2024, month: 12, season: "winter" }, { year: 2025, month: 1, season: "winter" }]))).toEqual({ one: "month", many: "months" });
    expect(rowsCalled(table([key("month"), key("season", "text"), key("hour")], [{ month: 1, season: "winter", hour: 1 }, { month: 1, season: "winter", hour: 2 }, { month: 7, season: "summer", hour: 1 }]))).toEqual({ one: "hour", many: "hours" });
  });

  it("is rows where more than one thing varies that is not a time, or a key has a name of a reader's own", () => {
    expect(rowsCalled(table([key("station", "text"), key("year")], [{ station: "WU", year: 2024 }, { station: "X4", year: 2025 }]))).toEqual({ one: "row", many: "rows" });
    expect(rowsCalled(table([key("any")], [{ any: 2024 }, { any: 2025 }]))).toEqual({ one: "row", many: "rows" });
  });

  it("is said by the keys there are where a single row stands, and nothing varies", () => {
    expect(rowsCalled(table([key("year")], [{ year: 2025 }]))).toEqual({ one: "year", many: "years" });
    expect(rowsCalled(table([key("year")], []))).toEqual({ one: "year", many: "years" });
  });

  /** A table pasted by a reader names its columns as the reader wrote them. */
  it("is what its keys name however a reader wrote their names", () => {
    expect(rowsCalled(table([key("Year")], [{ Year: 2024 }, { Year: 2025 }]))).toEqual({ one: "year", many: "years" });
    expect(rowsCalled(table([key("YEAR"), key("Month")], [{ YEAR: 2024, Month: 12 }, { YEAR: 2025, Month: 1 }]))).toEqual({ one: "month", many: "months" });
  });

  it("is rows where the table has no keys", () => {
    expect(rowsCalled({ columns: [{ name: "town", kind: "text" }], rows: [{ town: "Badalona" }, { town: "Girona" }] })).toEqual({ one: "row", many: "rows" });
  });
});
