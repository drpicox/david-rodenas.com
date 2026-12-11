import { describe, expect, it } from "vitest";
import { aKit } from "../aKit";
import type { Evaluation } from "../Evaluation";
import type { NodeKind } from "../NodeKind";
import { resolvedEditor } from "../resolvedEditor";
import type { Table } from "../Table";
import { creditLines } from "./creditLines";
import { formulaNode } from "./formulaNode";
import { groupNode } from "./groupNode";
import { joinNode } from "./joinNode";
import { keepNode } from "./keepNode";
import { mergedCredits } from "./mergedCredits";
import { seasonNode } from "./seasonNode";
import { sortNode } from "./sortNode";
import { stackNode } from "./stackNode";
import { topNode } from "./topNode";
import { ROW_TESTS, type RowTest } from "../ROW_TESTS";

const read = () => {
  throw new Error("no files here");
};
const ran = (kind: NodeKind, inputs: Record<string, unknown>) => kind.run(inputs, { read });
const out = (kind: NodeKind, inputs: Record<string, unknown>) => ran(kind, inputs).outputs?.["table"] as Table;

const heat: Table = {
  columns: [
    { name: "year", kind: "number", key: true },
    { name: "month", kind: "number", key: true },
    { name: "tx", kind: "number", unit: "°C" },
    { name: "tn", kind: "number", unit: "°C" },
  ],
  rows: [
    { year: 2023, month: 1, tx: 14, tn: 6 },
    { year: 2023, month: 7, tx: 30, tn: 22 },
    { year: 2024, month: 1, tx: 16, tn: 8 },
    { year: 2024, month: 7, tx: 32, tn: null },
  ],
  credits: [{ said: "Meteocat.", refreshed: "2026-10-02" }],
};
const air: Table = {
  columns: [
    { name: "year", kind: "number", key: true },
    { name: "month", kind: "number", key: true },
    { name: "no2", kind: "number", unit: "µg/m³" },
    { name: "tx", kind: "number" },
  ],
  rows: [
    { year: 2023, month: 1, no2: 40, tx: 1 },
    { year: 2023, month: 7, no2: 20, tx: 2 },
    { year: 2024, month: 7, no2: 18, tx: 3 },
  ],
  credits: [{ said: "XVPCA." }],
};
const tx = (table: Table) => table.rows.map((row) => row["tx"]);

describe("keeping some rows", () => {
  it("keeps the rows whose column is as asked, comparing numbers as numbers", () => {
    expect(tx(out(keepNode, { table: heat, column: "tx", is: "at-least", value: "16" }))).toEqual([30, 16, 32]);
    expect(tx(out(keepNode, { table: heat, column: "month", is: "equals", value: "7" }))).toEqual([30, 32]);
    expect(tx(out(keepNode, { table: heat, column: "month", is: "one-of", value: "1, 12" }))).toEqual([14, 16]);
  });

  it("says how many it kept of how many, and keeps the table's credits", () => {
    const result = ran(keepNode, { table: heat, column: "tx", is: "below", value: "20" });
    expect(result.said).toBe("2 of 4 rows");
    expect((result.outputs?.["table"] as Table).credits).toEqual(heat.credits);
  });

  it("drops a row whose column holds nothing, unless what is asked is that it hold nothing", () => {
    expect(out(keepNode, { table: heat, column: "tn", is: "differs", value: "6" }).rows.length).toBe(2);
    expect(tx(out(keepNode, { table: heat, column: "tn", is: "is-empty" }))).toEqual([32]);
    expect(tx(out(keepNode, { table: heat, column: "tn", is: "has-a-value" }))).toEqual([14, 30, 16]);
  });

  it("keeps the rows between two values, both ends in", () => {
    expect(tx(out(keepNode, { table: heat, column: "tx", is: "between", value: "16 30" }))).toEqual([30, 16]);
  });

  it("keeps every row while it asks for a value and none is chosen, and says to choose one, where keeping none would look as if the data had gone", () => {
    const result = ran(keepNode, { table: heat, column: "month", is: "equals", value: "" });
    expect([tx(result.outputs?.["table"] as Table), result.said]).toEqual([[14, 30, 16, 32], "4 of 4 rows · choose a value"]);
    expect(ran(keepNode, { table: heat, column: "tx", is: "at-least", value: " " }).said).toBe("4 of 4 rows · choose a value");
    expect(ran(keepNode, { table: heat, column: "tn", is: "has-a-value", value: "" }).said, "a test that asks for no value").toBe("3 of 4 rows");
  });

  it("says each test as a reader would read it", () => {
    expect(Object.values(ROW_TESTS).map((test) => test.label)).toEqual(["equals", "differs from", "is below", "is at most", "is above", "is at least", "is between", "is one of", "contains", "has a value", "is empty"]);
    expect(ROW_TESTS["between"]?.test("b", "a c")).toBe(true);
  });

  it("asks, of each test, what a reader writes for it: one value to be or not to be, an end where the rows kept start or stop, the two ends of a stretch, several values, some words, or nothing", () => {
    expect(Object.fromEntries(Object.entries(ROW_TESTS).map(([name, test]) => [name, test.asks]))).toEqual({
      equals: "one",
      differs: "one",
      below: "end",
      "at-most": "end",
      above: "end",
      "at-least": "end",
      between: "two",
      "one-of": "several",
      contains: "words",
      "has-a-value": "nothing",
      "is-empty": "nothing",
    });
  });

  /**
   * What a test asks for is said beside it, and nowhere else, so that a test
   * added among them is offered its value as it asks, in the node and on the
   * board, with no list of names elsewhere to add it to; and a way of asking
   * no one has said how to offer is caught here. A dial on the board turns
   * one value: a list where it is one of a few, to be or not to be or an end
   * among words.
   */
  it("offers each of its tests the value it asks for, of a few years and of a few words: in the node one of them to be or not, or an end to start or stop at, and two of them for a stretch; on the board a list of one to be or not, or of an end among words, and a slider for an end among numbers; and words to write for several, for some words, and where nothing is asked", () => {
    const value = keepNode.inputs.find((input) => input.name === "value")!;
    const columns = {
      years: { columns: [{ name: "c", kind: "number", key: true }], rows: [{ c: 2007 }, { c: 2008 }, { c: 2009 }] },
      words: { columns: [{ name: "c", kind: "text" }], rows: [{ c: "winter" }, { c: "summer" }] },
    } satisfies Record<string, Table>;
    const offered = (is: string, table: Table) =>
      (["node", "board"] as const).map((at) => {
        const handed: Evaluation = new Map([["k", { state: "done", inputs: { table, column: "c", is, value: "" }, outputs: {}, settled: { column: "c" }, said: "", key: [] }]]);
        return resolvedEditor({ id: "k", kind: "keep", x: 0, y: 0, values: { column: "c", is } }, value, aKit, read, handed, at).kind;
      });
    /** In the node, and on the board: of years, and of words. */
    const asks: Record<(typeof ROW_TESTS)[RowTest]["asks"], { readonly years: readonly string[]; readonly words: readonly string[] }> = {
      one: { years: ["choice", "choice"], words: ["choice", "choice"] },
      end: { years: ["choice", "number"], words: ["choice", "choice"] },
      two: { years: ["span", "text"], words: ["span", "text"] },
      several: { years: ["text", "text"], words: ["text", "text"] },
      words: { years: ["text", "text"], words: ["text", "text"] },
      nothing: { years: ["text", "text"], words: ["text", "text"] },
    };
    for (const [is, test] of Object.entries(ROW_TESTS)) expect({ years: offered(is, columns.years), words: offered(is, columns.words) }, is).toEqual(asks[test.asks]);
  });
});

describe("a filter given another column", () => {
  const months: Table = {
    columns: [
      { name: "year", kind: "number", key: true },
      { name: "whole", kind: "text" },
      { name: "tn", kind: "number", unit: "°C" },
    ],
    rows: [
      { year: 2008, whole: "yes", tn: 21 },
      { year: 2007, whole: "yes", tn: 20 },
      { year: 2009, whole: "no", tn: 22 },
    ],
  };
  const asked = { table: months, column: "whole", is: "equals", value: "yes" };
  /** The filter's column written anew, and its other inputs as its kind writes them again, run on the table. */
  const given = (column: string, handed: Record<string, unknown> = asked) => {
    const values = { column, is: String(handed["is"]), value: String(handed["value"]) };
    return { ...values, ...keepNode.refit?.("column", values, handed)?.values };
  };

  it("keeps every row of a column of numbers: at least the lowest of them, which a reader then raises", () => {
    expect(given("year")).toEqual({ column: "year", is: "at-least", value: "2007" });
    expect(ran(keepNode, { table: months, ...given("year") }).said).toBe("3 of 3 rows");
  });

  it("keeps every row of a column of words that has a value, the value it asked for rubbed out", () => {
    expect(given("whole", { ...asked, column: "tn", is: "above", value: "20" })).toEqual({ column: "whole", is: "has-a-value", value: undefined });
  });

  it("says what it asked before, and asks now, as a reader reads it", () => {
    expect(keepNode.refit?.("column", { column: "year", is: "equals", value: "yes" }, asked)).toMatchObject({ was: "whole equals yes", now: "year is at least 2007, keeping every row" });
  });

  it("lets its value go, given a test under which it keeps no row, and keeps every row until another is chosen", () => {
    const fromTheFirst = { table: months, column: "year", is: "at-least", value: "2007" };
    const values = { column: "year", is: "below", value: "2007" };
    const refit = keepNode.refit?.("is", values, fromTheFirst);
    expect(refit).toMatchObject({ values: { value: undefined }, was: "year is at least 2007" });
    expect(ran(keepNode, { table: months, ...values, ...refit?.values }).said).toBe("3 of 3 rows · choose a value");
  });

  it("is left as it is where it asked nothing yet, which keeps every row already, or the column is the one it had", () => {
    expect(keepNode.refit?.("column", { column: "year", is: "equals" }, { ...asked, value: "" })).toBeUndefined();
    expect(keepNode.refit?.("column", { column: "year", is: "has-a-value" }, { ...asked, is: "has-a-value" })).toBeUndefined();
    expect(keepNode.refit?.("column", { column: "whole", is: "equals", value: "yes" }, asked)).toBeUndefined();
    expect(keepNode.refit?.("value", { column: "whole", is: "equals", value: "no" }, asked), "another input written").toBeUndefined();
    expect(keepNode.refit?.("value", { column: "year", is: "equals", value: "2008" }, asked), "a value written for a column given since it last ran").toBeUndefined();
    expect(keepNode.refit?.("column", { column: "year", is: "equals", value: "yes" }, {}), "a filter that has not run").toBeUndefined();
  });
});

describe("sorting, and the first rows", () => {
  it("sorts by a column, rising or falling, with what holds nothing last", () => {
    expect(out(sortNode, { table: heat, by: "tn", order: "falling" }).rows.map((row) => row["tn"])).toEqual([22, 8, 6, null]);
  });

  it("takes the rows with the most of a column, or the least", () => {
    expect(tx(out(topNode, { table: heat, by: "tx", count: 2, end: "highest" }))).toEqual([32, 30]);
    expect(tx(out(topNode, { table: heat, by: "tx", count: 1, end: "lowest" }))).toEqual([14]);
  });

  it("leaves out a row whose column holds nothing, which has neither the most of it nor the least", () => {
    const tn = (table: Table) => table.rows.map((row) => row["tn"]);
    expect(tn(out(topNode, { table: heat, by: "tn", count: 4, end: "lowest" }))).toEqual([6, 8, 22]);
    expect(tn(out(topNode, { table: heat, by: "tn", count: 4, end: "highest" }))).toEqual([22, 8, 6]);
  });

  it("takes them, asked to, from each group of rows that share a column, a group after another", () => {
    const hottest = out(topNode, { table: heat, by: "tx", count: 1, end: "highest", per: "month" });
    expect(hottest.rows.map((row) => [row["month"], row["tx"]])).toEqual([
      [1, 16],
      [7, 32],
    ]);
  });
});

describe("grouping rows, and summing each group up", () => {
  it("makes a row a group, its keys first, then the column summed up as asked, then how many rows it had", () => {
    const yearly = out(groupNode, { table: heat, by: "year", value: "tx", how: "mean" });
    expect(yearly.columns.map((column) => [column.name, column.key ?? false])).toEqual([["year", true], ["tx", false], ["rows", false]]);
    expect(yearly.rows).toEqual([{ year: 2023, tx: 22, rows: 2 }, { year: 2024, tx: 24, rows: 2 }]);
  });

  it("groups by two columns, and leaves out of a mean what holds nothing", () => {
    const monthly = out(groupNode, { table: heat, by: "month", and: "year", value: "tn", how: "highest" });
    expect(monthly.rows).toEqual([
      { month: 1, year: 2023, tn: 6, rows: 1 },
      { month: 1, year: 2024, tn: 8, rows: 1 },
      { month: 7, year: 2023, tn: 22, rows: 1 },
      { month: 7, year: 2024, tn: null, rows: 1 },
    ]);
  });

  it("calls the column it sums up what it is asked to, so two groupings of one column can be joined and told apart", () => {
    const evenings = out(groupNode, { table: heat, by: "year", value: "tx", how: "highest", name: "hottest" });
    expect(evenings.columns.map((column) => column.name)).toEqual(["year", "hottest", "rows"]);
    expect(evenings.rows[1]).toEqual({ year: 2024, hottest: 32, rows: 2 });
  });

  it("knows no way of summing up by a name every object answers to, toString or constructor, and says so as of any name there is none of", () => {
    for (const how of ["toString", "valueOf", "constructor", "hasOwnProperty", "__proto__"]) expect(() => out(groupNode, { table: heat, by: "year", value: "tx", how }), how).toThrow(`as its: there is no ${how}: there are mean, sum, median, lowest, highest, count`);
  });

  it("counts, with nothing to sum up", () => {
    expect(out(groupNode, { table: heat, by: "month", how: "count" }).rows).toEqual([{ month: 1, rows: 2 }, { month: 7, rows: 2 }]);
  });
});

describe("joining two tables", () => {
  it("matches rows on the keys both have, and keeps every column of both, renaming the second of two of a name", () => {
    const both = ran(joinNode, { left: heat, right: air });
    const table = both.outputs?.["table"] as Table;
    expect(table.columns.map((column) => column.name)).toEqual(["year", "month", "tx", "tn", "no2", "tx2"]);
    expect(table.rows).toEqual([
      { year: 2023, month: 1, tx: 14, tn: 6, no2: 40, tx2: 1 },
      { year: 2023, month: 7, tx: 30, tn: 22, no2: 20, tx2: 2 },
      { year: 2024, month: 7, tx: 32, tn: null, no2: 18, tx2: 3 },
    ]);
    expect(both.settled).toEqual({ on: "year month" });
    expect(both.said).toBe("3 rows matched, of 4 and 3");
    expect(table.columns.filter((column) => column.joined).map((column) => column.name)).toEqual(["no2", "tx2"]);
  });

  it("names a column it brings beside one of the same name apart from every other, those it brings too: a tx beside a tx, and a tx2 it brings, is tx3", () => {
    const air2: Table = { ...air, columns: [air.columns[0]!, air.columns[1]!, { name: "tx2", kind: "number" }, { name: "tx", kind: "number" }], rows: air.rows.map((row) => ({ ...row, tx2: 100 + Number(row["tx"]) })) };
    const table = out(joinNode, { left: heat, right: air2 });
    expect([table.columns.map((column) => column.name), table.rows[0]]).toEqual([
      ["year", "month", "tx", "tn", "tx2", "tx3"],
      { year: 2023, month: 1, tx: 14, tn: 6, tx2: 101, tx3: 1 },
    ]);
  });

  it("owes the credits of both", () => {
    expect(creditLines(out(joinNode, { left: heat, right: air }))).toEqual(["Meteocat. Brought up to date 2026-10-02.", "XVPCA."]);
    expect(mergedCredits(heat, heat)).toEqual(heat.credits);
  });

  it("matches on the columns it is told to, and refuses one a table has not got", () => {
    expect(out(joinNode, { left: heat, right: air, on: "year" }).rows.length).toBe(2 * 2 + 2 * 1);
    expect(() => ran(joinNode, { left: heat, right: air, on: "station" })).toThrow("on: the left table has no column station");
  });
});

describe("a new column, worked out of the others", () => {
  it("adds the column a formula makes, with nothing where a column it reads has nothing", () => {
    const range = out(formulaNode, { table: heat, name: "range", formula: "tx - tn", unit: "°C" });
    expect(range.columns.at(-1)).toEqual({ name: "range", kind: "number", unit: "°C", about: "tx - tn" });
    expect(range.rows.map((row) => row["range"])).toEqual([8, 8, 8, null]);
  });

  it("refuses a formula that reads a column the table has not got", () => {
    expect(() => ran(formulaNode, { table: heat, name: "x", formula: "rain * 2" })).toThrow("formula: the table has no column rain");
  });
});

describe("the season taken out", () => {
  it("takes from each value the mean of its month, so what is left is how unusual it was", () => {
    const anomalies = out(seasonNode, { table: heat, column: "tx", by: "month" });
    expect(tx(anomalies)).toEqual([-1, -1, 1, 1]);
    expect(anomalies.columns.find((column) => column.name === "tx")?.about).toBe("tx less its month's mean");
  });

  it("does every measured column when none is named", () => {
    const anomalies = out(seasonNode, { table: heat, by: "month" });
    expect(anomalies.rows.map((row) => row["tn"])).toEqual([-1, 0, 1, null]);
    expect(anomalies.rows.map((row) => row["year"])).toEqual([2023, 2023, 2024, 2024]);
  });
});

describe("two tables stacked", () => {
  it("puts the rows of one under the other's, with a column that says where each came from", () => {
    const stacked = out(stackNode, { a: heat, b: air, "a-name": "Fabra", "b-name": "Eixample" });
    expect(stacked.columns.map((column) => column.name)).toEqual(["from", "year", "month", "tx", "tn", "no2"]);
    expect(stacked.rows.length).toBe(7);
    expect(stacked.rows[6]).toEqual({ from: "Eixample", year: 2024, month: 7, tx: 3, tn: null, no2: 18 });
  });
});
