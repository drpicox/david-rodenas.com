import { describe, expect, it } from "vitest";
import type { Table } from "../Table";
import { barsNode } from "./barsNode";
import { yourDataNode } from "./yourDataNode";

const read = () => {
  throw new Error("no files here");
};
const ran = (text: string) => yourDataNode.run({ text }, { read });
const out = (text: string) => ran(text).outputs?.["table"] as Table;

/** The page's own table, as Your own writes it, with a spreadsheet's four rows pasted where a tap left the caret, at the end of its third line. */
const MIXED = "year, value\n2021, 3\n2022, 5year\tvalue\n2019\t3\n2020\t5\n2021\t4\n2022\t7\n2023, 4\n2024, 8\n2025, 7";

describe("your own numbers", () => {
  it("reads a table pasted as text, its first line the names, numbers as numbers, and its years as what says which row a row is", () => {
    const table = out("year, rain\n2023, 410.5\n2024, 389");
    expect(table.columns).toEqual([{ name: "year", kind: "number", key: true }, { name: "rain", kind: "number" }]);
    expect(table.rows).toEqual([{ year: 2023, rain: 410.5 }, { year: 2024, rain: 389 }]);
  });

  /**
   * A column of whole years says which row a row is when it is called the
   * year, in the language a reader writes in, or when it stands first, down
   * the side of the table; anywhere else a column of numbers from a thousand
   * to three thousand is likelier what was measured — a height, the rain, a
   * count of visitors — and taken for the years, it was what the bars ran
   * along, and the years what they drew.
   */
  it("takes for the years a column called the year, in a reader's own language, or else the first, if its every value is a whole year; never another that only looks like years", () => {
    const keys = (text: string) => out(text).columns.filter((column) => column.key).map((column) => column.name);
    expect(keys("city;visitors;any\nGirona;1500;2023\nLleida;1800;2024")).toEqual(["any"]);
    expect(keys("visitors, year\n1500, 2023\n1800, 2024\n1700, 2025")).toEqual(["year"]);
    expect(keys("station, elevation, year\nMontseny, 1200, 2021\nCadí, 2400, 2021\nMontserrat, 1236, 2021")).toEqual(["year"]);
    expect(keys("Besucher, Jahr\n1500, 2023\n1800, 2024")).toEqual(["Jahr"]);
    expect(keys("when, value\n2021, 3\n2022, 5")).toEqual(["when"]);
    expect(keys("city, rain\nGirona, 1200\nLleida, 1500\nTarragona, 1100")).toEqual([]);
    expect(keys("month, rain\n1, 40\n2, 35")).toEqual([]);
    expect(keys("year, rain\n2023, 410.5\n, 389")).toEqual([]);
    expect(keys("year, rain\n2023.5, 410.5\n2024, 389")).toEqual([]);
    expect(keys("year")).toEqual([]);
  });

  it("is drawn, as bars left as they come, as what was measured along what says which row a row is: the heights of the mountains, not the year they were measured in", () => {
    const pasted = out("station, elevation, year\nMontseny, 1200, 2021\nCadí, 2400, 2021\nMontserrat, 1236, 2021");
    expect(barsNode.run({ table: pasted }, { read }).painting?.caption).toBe("elevation by station, 3 bars");
  });

  it("takes semicolons or tabs between values, and a comma for a decimal point then", () => {
    const table = out("city;temp\nGirona;15,5\nLleida;");
    expect(table.columns).toEqual([{ name: "city", kind: "text" }, { name: "temp", kind: "number" }]);
    expect(table.rows).toEqual([{ city: "Girona", temp: 15.5 }, { city: "Lleida", temp: null }]);
  });

  it("says what it needs, given nothing", () => {
    expect(() => ran(" ")).toThrow("paste a table: a first line of names, then a line a row");
  });
});

/**
 * A paste that went into the middle of the table already there, where a tap
 * left the caret, read as a table of words with no column of numbers, and
 * the picture said so — "height: the table has no column of numbers" — which
 * says nothing of where the paste went wrong. The first line of the text
 * that cannot be a row of the table its first line names says so instead,
 * by its number, as the box shows it, and as it reads.
 */
describe("a paste that does not read", () => {
  it("names the first line that is no row of the table: the one where a spreadsheet's rows were pasted into the middle of the table there", () => {
    expect(() => ran(MIXED)).toThrow("line 3 does not read: 2022, 5year value (3 values, where the first line has 2 names)");
  });

  it("names a line that has fewer values than the first line has names, or more: a comma written for a decimal point in a table of commas is one more", () => {
    expect(() => ran("year, value\n2024, 1\n2025")).toThrow("line 3 does not read: 2025 (1 value, where the first line has 2 names)");
    expect(() => ran("city, temp\nGirona, 15,5")).toThrow("line 2 does not read: Girona, 15,5 (3 values, where the first line has 2 names)");
    expect(() => ran("city\nBarcelona, Spain")).toThrow("line 2 does not read: Barcelona, Spain (2 values, where the first line has 1 name)");
  });

  it("counts its lines as the box shows them, the empty ones too", () => {
    expect(() => ran("year, value\n\n2024, 1\n\n2025")).toThrow("line 5 does not read");
  });

  it("says a long line as far as forty characters", () => {
    expect(() => ran(`name, value\n${"Montserrat, ".repeat(6)}1`)).toThrow("line 2 does not read: Montserrat, Montserrat, Montserrat, Mont… (7 values, where the first line has 2 names)");
  });

  /** No one types a tab into a value, and a spreadsheet copies its cells with one: a row copied from one reads in a table written with commas. */
  it("reads a tab as what parts two values, whatever the first line parts them with", () => {
    expect(out("year, value\n2024, 1\n2025\t2").rows).toEqual([{ year: 2024, value: 1 }, { year: 2025, value: 2 }]);
  });

  /** A spreadsheet copies an empty last cell as a tab at the end of its line, and a table saved by one may end every line with its separator. */
  it("reads values left empty at the end of a line as nothing, and a first line ending in its separator as naming no more", () => {
    expect(out("city\ttemp\nGirona\t15,5\nLleida\t").rows).toEqual([{ city: "Girona", temp: 15.5 }, { city: "Lleida", temp: null }]);
    const table = out("year, value,\n2024, 1,\n2025, 2");
    expect(table.columns.map((column) => column.name)).toEqual(["year", "value"]);
    expect(table.rows).toEqual([{ year: 2024, value: 1 }, { year: 2025, value: 2 }]);
  });

  /**
   * A second range pasted after the first, a caret left at the start of a
   * line, or rows added after the sample by hand and a range pasted after
   * them: the pasted range's first line of names stands where a row should,
   * with as many values as a row, and was read as one — every column a
   * column of words, and the picture after it said the table had no column
   * of numbers.
   */
  it("names a line of the first line's names again, standing where a row should, as where a range is pasted after another, whether the range ends in a new line, as a spreadsheet copies one, or not", () => {
    expect(() => ran("year\tvalue\n2019\t3\n2020\t5\nyear\tvalue\n2021\t4\n2022\t7\n")).toThrow("line 4 does not read: year value (the first line's names again)");
    expect(() => ran("year\tvalue\n2019\t3\n2020\t5\nyear\tvalue\n2021\t4\n2022\t7")).toThrow("line 4 does not read: year value (the first line's names again)");
    expect(() => ran("year, value\n2021, 3\n2025, 7\nYear\t Value\n2026\t9")).toThrow("line 4 does not read: Year Value (the first line's names again)");
  });

  it("names a line of other names standing among rows of numbers, as where a table of other names is pasted into this one", () => {
    expect(() => ran("year, value\n2021, 3\nany\tvisitants\n2019\t3\n2020\t5\n2022, 5")).toThrow("line 3 does not read: any visitants (a line of names, among rows of numbers)");
    expect(() => ran("year, value\n2021, 3\ncity\ttemp\nGirona\t15\nLleida\t17\n2022, 5")).toThrow("line 3 does not read: city temp (a line of names, among rows of numbers)");
    expect(() => ran("year, value\n2021, 3\n\tvisitants\n2019\t3")).toThrow("line 3 does not read: visitants (a line of names, among rows of numbers)");
  });

  it("names the first line that does not read, whichever way it does not", () => {
    expect(() => ran("year, value\n2021\nyear, value")).toThrow("line 2 does not read: 2021 (1 value, where the first line has 2 names)");
    expect(() => ran("year, value\nyear, value\n2021")).toThrow("line 2 does not read: year, value (the first line's names again)");
  });

  /** A word where a row has a number makes the column one of words, as it did: a mark for a number not known, a total, a code. Only a whole line of names stands for one. */
  it("still reads a row with a word where the other rows have a number, or a table whose rows are not numbered", () => {
    const columns = (text: string) => out(text).columns.map(({ name, kind }) => `${name} ${kind}`);
    expect(columns("year, value\n2021, 3\n2022, n/a\n2023, 5")).toEqual(["year number", "value text"]);
    expect(columns("year, value\n2021, 3\n2022, 5\nTotal, 8")).toEqual(["year text", "value number"]);
    expect(columns("year, rain\n2021, 400\nn/a, 300")).toEqual(["year text", "rain number"]);
    expect(columns("city, temp\nGirona, 15\nLleida, n/a\nciutat, temperatura")).toEqual(["city text", "temp text"]);
    expect(columns("year, note\n2021, good\nunknown, bad")).toEqual(["year text", "note text"]);
  });

  /** A spreadsheet copies a column with no name with nothing at its head: the first line ends in a tab, and the rows fill it. */
  it("names a column the first line leaves without a name, where the rows fill it, by where it stands", () => {
    const table = out("year\tvalue\t\n2021\t3\tx\n2022\t5\ty");
    expect(table.columns.map((column) => column.name)).toEqual(["year", "value", "column3"]);
    expect(table.rows).toEqual([{ year: 2021, value: 3, column3: "x" }, { year: 2022, value: 5, column3: "y" }]);
    expect(() => ran("year\tvalue\t\n2021\t3\tx\tz")).toThrow("line 2 does not read: 2021 3 x z (4 values, where the first line has 3 names)");
  });

  it("reads the paste whole once the table there is chosen whole and pasted over", () => {
    expect(out("year\tvalue\n2019\t3\n2020\t5\n2021\t4\n2022\t7").rows).toEqual([
      { year: 2019, value: 3 },
      { year: 2020, value: 5 },
      { year: 2021, value: 4 },
      { year: 2022, value: 7 },
    ]);
  });
});
