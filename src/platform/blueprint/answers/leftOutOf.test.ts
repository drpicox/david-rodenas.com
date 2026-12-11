import { describe, expect, it } from "vitest";
import { aKit } from "../aKit";
import type { Blueprint } from "../Blueprint";
import type { Evaluation } from "../Evaluation";
import { evaluateBlueprint } from "../run/evaluateBlueprint";
import { leftOutOf } from "./leftOutOf";
import { parseBlueprint } from "../text/parseBlueprint";
import type { Table } from "../Table";

const left = (lines: readonly string[], picture: string) => {
  const { blueprint } = parseBlueprint(lines.join("\n"), aKit);
  return leftOutOf(blueprint, aKit, evaluateBlueprint(blueprint, aKit, { read: () => "" }), picture);
};

/**
 * The change each decade of the first example is fitted without the first
 * year, not measured whole, and the year still running, which its bars draw
 * beside it: the words around the board said the line went through the
 * whole years, and nothing on the board said which those were.
 */
describe("the rows the steps before a picture left out of what it shows", () => {
  it("are named by their keys under a number worked out without them, with the step that left them out, however far back", () => {
    expect(left(["n = nights", 'some = keep "Not the first nor the last" table: n column: year is: between value: "2001 2003"', "fit = trend table: some y: nights", 'r = readout "Each decade" value: fit.per-ten'], "r")).toBe("2000 and 2004 left out by Not the first nor the last");
  });

  it("are named under a chart of the table it draws, one by one, by what the step is called where it has no title of its own", () => {
    expect(left(["n = nights", "some = keep table: n column: year is: at-least value: 2003", 'b = bars "Nights" table: some'], "b")).toBe("2000, 2001 and 2002 left out by Keep rows");
    expect(left(["n = nights", "some = keep table: n column: year is: below value: 2004", 'b = bars "Nights" table: some'], "b")).toBe("2004 left out by Keep rows");
    expect(left(["n = nights", "some = keep table: n column: year is: at-least value: 2002", 'b = bars "Nights" table: some'], "b")).toBe("2000 and 2001 left out by Keep rows");
    expect(left(["n = nights", "some = keep table: n column: year is: at-least value: 2001", 'b = bars "Nights" table: some'], "b")).toBe("2000 left out by Keep rows");
  });

  it("are named for each step that left some out, the nearest first", () => {
    expect(left(["n = nights", 'a = keep "From 2001" table: n column: year is: at-least value: 2001', 'b = keep "Before 2004" table: a column: year is: below value: 2004', 'p = bars "Nights" table: b'], "p")).toBe("2004 left out by Before 2004; 2000 left out by From 2001");
  });

  it("are not named where a step left out more than a line can name, nor where none left any out", () => {
    expect(left(["n = nights", "some = keep table: n column: year is: at-least value: 2004", 'b = bars "Nights" table: some'], "b"), "four years").toBeUndefined();
    expect(left(["n = nights", "some = keep table: n column: year is: at-least value: 2000", 'b = bars "Nights" table: some'], "b")).toBeUndefined();
    expect(left(["n = nights", 'b = bars "Nights" table: n'], "b")).toBeUndefined();
  });

  it("are named once of a step whose rows come to the picture along two ways", () => {
    expect(left(["n = nights", 'some = keep "From 2001" table: n column: year is: at-least value: 2001', "a = keep table: some column: year is: at-least value: 2000", "b = keep table: some column: year is: below value: 2010", "j = join left: a right: b", 'p = bars "Nights" table: j y: nights'], "p")).toBe("2000 left out by From 2001");
  });

  it("are named of the steps its rows come through, not of one that only hands a step a number it was worked out with", () => {
    expect(left(["n = nights", 'a = keep "From 2001" table: n column: year is: at-least value: 2001', "s = summary table: a column: nights", 't = top "The most nights" table: n by: nights count: s.count', 'b = bars "Nights" table: t'], "b")).toBe("2000 left out by The most nights");
  });

  it("are not named under a picture that draws every row, though a line drawn over it was fitted without them, which its own words say", () => {
    expect(left(["n = nights", 'some = keep table: n column: year is: at-least value: 2001', "fit = trend table: some y: nights", 'b = bars "Nights" table: n line: fit.line'], "b")).toBeUndefined();
  });

  it("are named by the first column where their table has no keys, and not of a step that made its rows anew", () => {
    const table: Table = { columns: [{ name: "town", kind: "text" }, { name: "nights", kind: "number" }], rows: [{ town: "Badalona", nights: 1 }, { town: "Girona", nights: 2 }] };
    const [badalona] = table.rows;
    const blueprint: Blueprint = {
      nodes: [
        { id: "k", kind: "keep", x: 0, y: 0, values: {} },
        { id: "f", kind: "formula", x: 0, y: 0, values: {} },
        { id: "b", kind: "bars", x: 0, y: 0, values: {} },
        { id: "c", kind: "bars", x: 0, y: 0, values: {} },
      ],
      wires: [
        { from: { node: "k", pin: "table" }, to: { node: "b", pin: "table" } },
        { from: { node: "f", pin: "table" }, to: { node: "c", pin: "table" } },
      ],
    };
    const done = (gave: Table) => ({ state: "done" as const, inputs: { table }, outputs: { table: gave }, settled: {}, said: "", key: [] });
    const evaluation: Evaluation = new Map([
      ["k", done({ ...table, rows: [badalona!] })],
      ["f", done({ ...table, rows: [{ town: "Badalona", nights: 1 }] })],
    ]);
    expect([leftOutOf(blueprint, aKit, evaluation, "b"), leftOutOf(blueprint, aKit, evaluation, "c")]).toEqual(["Girona left out by Keep rows", undefined]);
  });
});
