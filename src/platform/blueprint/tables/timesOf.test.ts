import { describe, expect, it } from "vitest";
import type { Column } from "../Table";
import { timesOf } from "./timesOf";

const key = (name: string): Column => ({ name, kind: "number", key: true });

/** Which of a table's keys say when a row is, as a row is named, June 2026, and its rows are counted, months. */
describe("the keys that say when a row is", () => {
  it("are the hour, the day, the month, the season and the year, the finest first, as a date is written", () => {
    expect(timesOf(["year", "season", "month", "station", "hour", "day"].map(key)).map((column) => column.name)).toEqual(["hour", "day", "month", "season", "year"]);
  });

  it("are none of the keys that say what a row is about, a station, a file, a commit", () => {
    expect(timesOf(["station", "file", "commit"].map(key))).toEqual([]);
  });

  /** A table pasted by a reader names its columns as the reader wrote them. */
  it("are known by their names however a reader wrote them", () => {
    expect(timesOf(["Year", "MONTH"].map(key)).map((column) => column.name)).toEqual(["MONTH", "Year"]);
  });
});
