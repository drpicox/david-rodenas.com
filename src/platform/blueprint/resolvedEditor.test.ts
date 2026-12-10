import { describe, expect, it } from "vitest";
import { aKit } from "./aKit";
import type { PlacedNode } from "./Blueprint";
import type { Evaluation } from "./Evaluation";
import { evaluateBlueprint } from "./evaluateBlueprint";
import { resolvedEditor } from "./resolvedEditor";
import { saidBy } from "./saidBy";
import type { Table } from "./Table";

const read = () => "";
const nights: PlacedNode = { id: "n", kind: "nights", x: 0, y: 0, values: {} };
const bars: PlacedNode = { id: "b", kind: "bars", x: 0, y: 0, values: { y: "rain" } };
const pinOf = (kind: string, name: string) => aKit.kinds.get(kind)!.inputs.find((pin) => pin.name === name)!;

describe("how an input is written by hand", () => {
  it("is as its kind says: a range, or a choice", () => {
    expect(resolvedEditor(nights, pinOf("nights", "from"), aKit, read)).toEqual({ kind: "number", min: 1990, max: 2030, step: 1 });
    expect(resolvedEditor(nights, pinOf("nights", "place"), aKit, read).kind).toBe("choice");
  });

  it("is a choice among the columns of the table the node was handed, keeping what is written there even when it is not one of them", () => {
    const blueprint = { nodes: [nights, bars], wires: [{ from: { node: "n", pin: "table" }, to: { node: "b", pin: "table" } }] };
    const evaluation = evaluateBlueprint(blueprint, aKit, { read });
    expect(resolvedEditor(bars, pinOf("bars", "y"), aKit, read, evaluation)).toEqual({ kind: "choice", choices: [{ value: "year", label: "year" }, { value: "nights", label: "nights" }, { value: "rain", label: "rain" }] });
  });

  it("is, with nothing to say how, as its type takes", () => {
    expect(resolvedEditor(bars, pinOf("readout", "value"), aKit, read)).toEqual({ kind: "number" });
    expect(resolvedEditor(bars, pinOf("readout", "unit"), aKit, read)).toEqual({ kind: "text" });
  });

  it("is worked out from the data where its range depends on it, and as its type takes while the data is not there", () => {
    const pin = { name: "commit", label: "commit", type: "number", editor: (files: (path: string) => string) => ({ kind: "number" as const, max: Number(files("/n")) }) };
    expect(resolvedEditor(nights, pin, aKit, () => "7")).toEqual({ kind: "number", max: 7 });
    expect(
      resolvedEditor(nights, pin, aKit, () => {
        throw new Error("not yet");
      }),
    ).toEqual({ kind: "number" });
  });
});

describe("the value a filter asks for", () => {
  const seasons = { id: "s", kind: "your-data", x: 0, y: 0, values: { text: "season, month\nwinter, 1\nsummer, 7\nsummer, 8\n, 9" } };
  const keepWith = (values: PlacedNode["values"]): PlacedNode => ({ id: "k", kind: "keep", x: 0, y: 0, values });
  const filtered = (values: PlacedNode["values"]) => {
    const keep = keepWith(values);
    const evaluation = evaluateBlueprint({ nodes: [seasons, keep], wires: [{ from: { node: "s", pin: "table" }, to: { node: "k", pin: "table" } }] }, aKit, { read });
    return resolvedEditor(keep, pinOf("keep", "value"), aKit, read, evaluation);
  };
  /** A filter handed a row a year, from one year to another, as the months of a station are once a row a year. */
  const yearly = (first: number, last: number): Table => ({
    columns: [
      { name: "year", kind: "number", key: true },
      { name: "tn", kind: "number", unit: "°C" },
    ],
    rows: Array.from({ length: last - first + 1 }, (_, at) => ({ year: first + at, tn: 20 + at / 10 })),
  });
  const onYears = (values: PlacedNode["values"], table: Table, at?: "node" | "board") => {
    const keep = keepWith({ column: "year", ...values });
    const handed: Evaluation = new Map([["k", { state: "done", inputs: { table }, outputs: {}, settled: {}, said: "", key: [] }]]);
    return resolvedEditor(keep, pinOf("keep", "value"), aKit, read, handed, at);
  };
  const listed = (...values: string[]) => values.map((value) => ({ value, label: value }));
  const nineteen = Array.from({ length: 19 }, (_, at) => String(2007 + at));

  it("is one of the column's own values, where one is asked for", () => {
    expect(filtered({ column: "season", is: "equals" })).toEqual({ kind: "choice", choices: [{ value: "summer", label: "summer" }, { value: "winter", label: "winter" }] });
  });

  it("is one of the column's own values where a number is compared with one, saying where they run: the years there are, and no year before them", () => {
    expect(onYears({ is: "at-least" }, yearly(2007, 2025))).toEqual({ kind: "choice", choices: listed(...nineteen), hint: "the years here run from 2007 to 2025" });
    expect(onYears({ is: "at-most" }, yearly(2007, 2025))).toMatchObject({ kind: "choice", hint: "the years here run from 2007 to 2025" });
  });

  it("is two of the column's own values, a stretch from the one to the other, where it asks for the rows between two", () => {
    expect(onYears({ is: "between" }, yearly(2007, 2025))).toEqual({ kind: "span", choices: listed(...nineteen), hint: "the years here run from 2007 to 2025" });
  });

  it("keeps among them what is written there, in its place, even a value the column has not got", () => {
    expect(onYears({ is: "at-least", value: "2000" }, yearly(2007, 2009))).toMatchObject({ choices: listed("2000", "2007", "2008", "2009") });
    expect(onYears({ is: "between", value: "2008 2030" }, yearly(2007, 2009))).toMatchObject({ choices: listed("2007", "2008", "2009", "2030") });
  });

  it("is a number in the column's range where there are too many values to list, saying where they run, and what in", () => {
    expect(onYears({ is: "at-least" }, yearly(1960, 2025))).toEqual({ kind: "number", min: 1960, max: 2025, step: 1, hint: "the years here run from 1960 to 2025" });
    const tn = resolvedEditor(keepWith({ column: "tn", is: "above" }), pinOf("keep", "value"), aKit, read, new Map([["k", { state: "done", inputs: { table: yearly(1960, 2025) }, outputs: {}, settled: {}, said: "", key: [] }]]));
    expect(tn).toMatchObject({ kind: "number", min: 20, max: 27, hint: "the values of tn here run from 20 to 26.5 °C" });
  });

  it("is, on the board, a number in the column's range wherever numbers are compared, however few, so that a dial that is a slider stays one", () => {
    expect(onYears({ is: "at-least" }, yearly(2007, 2025), "board")).toEqual({ kind: "number", min: 2007, max: 2025, step: 1 });
    expect(onYears({ is: "between" }, yearly(2007, 2025), "board")).toEqual({ kind: "text" });
  });

  it("is words where several values are asked for, or some words, or the column is not known yet", () => {
    expect(filtered({ column: "month", is: "one-of" }).kind).toBe("text");
    expect(filtered({ column: "season", is: "contains" }).kind).toBe("text");
    expect(resolvedEditor(keepWith({ column: "season" }), pinOf("keep", "value"), aKit, read)).toEqual({ kind: "text" });
  });
});

describe("a value, as the editor that sets it says it", () => {
  it("names a choice, shows a number, and says yes or no", () => {
    expect(saidBy({ kind: "choice", choices: [{ value: "WU", label: "Badalona" }] }, "WU")).toBe("Badalona");
    expect(saidBy({ kind: "number", show: (value) => `day ${value}` }, 3)).toBe("day 3");
    expect(saidBy({ kind: "number" }, 0.4213)).toBe("0.421");
    expect(saidBy({ kind: "flag" }, true)).toBe("yes");
  });

  it("says a stretch from its one end to the other, or from the one end given on", () => {
    const years = { kind: "span" as const, choices: [{ value: "2015", label: "2015" }, { value: "2025", label: "2025" }] };
    expect(saidBy(years, "2015 2025")).toBe("2015 to 2025");
    expect(saidBy(years, "2015")).toBe("from 2015");
  });
});
