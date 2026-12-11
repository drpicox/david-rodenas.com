import { describe, expect, it } from "vitest";
import { aKit } from "../aKit";
import type { Blueprint, PlacedNode } from "../Blueprint";
import type { Evaluation } from "../Evaluation";
import { evaluateBlueprint } from "./evaluateBlueprint";
import { footOf } from "./footOf";
import { parseBlueprint } from "../text/parseBlueprint";
import { resolvedEditor } from "./resolvedEditor";
import { saidBy } from "./saidBy";
import type { Column, Table } from "../Table";
import { withDial } from "../edits/withDial";
import { withWire } from "../edits/withWire";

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
  const filtered = (values: PlacedNode["values"], at?: "node" | "board") => {
    const keep = keepWith(values);
    const evaluation = evaluateBlueprint({ nodes: [seasons, keep], wires: [{ from: { node: "s", pin: "table" }, to: { node: "k", pin: "table" } }] }, aKit, { read });
    return resolvedEditor(keep, pinOf("keep", "value"), aKit, read, evaluation, at);
  };
  /** A filter handed a row a year, from one year to another, as the months of a station are once a row a year. */
  const yearly = (first: number, last: number): Table => ({
    columns: [
      { name: "year", kind: "number", key: true },
      { name: "tn", kind: "number", unit: "°C" },
    ],
    rows: Array.from({ length: last - first + 1 }, (_, at) => ({ year: first + at, tn: 20 + at / 10 })),
  });
  /** A filter with these values written, run on a table: handed what is written, or what its inputs start with, and settled on the column written. */
  const ranOn = (table: Table, values: PlacedNode["values"]): Evaluation => new Map([["k", { state: "done", inputs: { table, is: "equals", value: "", ...values }, outputs: {}, settled: { column: String(values["column"]) }, said: "", key: [] }]]);
  const onYears = (values: PlacedNode["values"], table: Table, at?: "node" | "board") => {
    const keep = keepWith({ column: "year", ...values });
    return resolvedEditor(keep, pinOf("keep", "value"), aKit, read, ranOn(table, keep.values), at);
  };
  /** A filter on one column of numbers, handed a row for each of them. */
  const onNumbers = (values: PlacedNode["values"], name: string, numbers: readonly number[], more: Partial<Column> = {}) => {
    const keep = keepWith({ column: name, ...values });
    const table: Table = { columns: [{ name, kind: "number", ...more }], rows: numbers.map((number) => ({ [name]: number })) };
    return resolvedEditor(keep, pinOf("keep", "value"), aKit, read, ranOn(table, keep.values));
  };
  const listed = (...values: string[]) => values.map((value) => ({ value, label: value }));
  const nineteen = Array.from({ length: 19 }, (_, at) => String(2007 + at));

  it("is one of the column's own values, where one is asked for", () => {
    expect(filtered({ column: "season", is: "equals" })).toEqual({ kind: "choice", choices: [{ value: "summer", label: "summer" }, { value: "winter", label: "winter" }] });
  });

  it("is one of the column's own values where a number is compared with one, saying where they run: the years there are, and no year before them", () => {
    expect(onYears({ is: "at-least" }, yearly(2007, 2025))).toEqual({ kind: "choice", choices: listed(...nineteen), hint: "from 2007 to 2025, the values of year here" });
    expect(onYears({ is: "at-most" }, yearly(2007, 2025))).toMatchObject({ kind: "choice", hint: "from 2007 to 2025, the values of year here" });
  });

  it("is two of the column's own values, a stretch from the one to the other, where it asks for the rows between two", () => {
    expect(onYears({ is: "between" }, yearly(2007, 2025))).toEqual({ kind: "span", choices: listed(...nineteen), hint: "from 2007 to 2025, the values of year here" });
  });

  it("lists a column's numbers in the order they run, below zero as above it, each said as a picture says it, so that a stretch chosen in the list's order keeps the rows between its ends", () => {
    const span = onNumbers({ is: "between" }, "change", [5, -3, 0, -10, 12]);
    expect(span).toEqual({ kind: "span", choices: [{ value: "-10", label: "−10" }, { value: "-3", label: "−3" }, { value: "0", label: "0" }, { value: "5", label: "5" }, { value: "12", label: "12" }], hint: "from −10 to 12, the values of change here" });
    expect(onNumbers({ is: "equals" }, "tn", [21.64, 21.103333333333335, 20.936666666666667, -0.25])).toMatchObject({ choices: [{ value: "-0.25", label: "−0.25" }, { value: "20.936666666666667", label: "20.94" }, { value: "21.103333333333335", label: "21.1" }, { value: "21.64", label: "21.64" }] });
    expect(onNumbers({ is: "at-least", value: "abc" }, "change", [2, 10]), "a value written that is no number, after the numbers").toMatchObject({ choices: [{ value: "2" }, { value: "10" }, { value: "abc", label: "abc" }] });
  });

  it("lists words as a dictionary has them, the order a filter compares words in; and words with spaces in them are written, never a stretch, whose two ends are read apart by the space between them", () => {
    const between = (...rows: string[]) => {
      const keep = keepWith({ column: "name", is: "between" });
      const words = { id: "s", kind: "your-data", x: 0, y: 0, values: { text: `name\n${rows.join("\n")}` } };
      const evaluation = evaluateBlueprint({ nodes: [words, keep], wires: [{ from: { node: "s", pin: "table" }, to: { node: "k", pin: "table" } }] }, aKit, { read });
      return resolvedEditor(keep, pinOf("keep", "value"), aKit, read, evaluation);
    };
    expect(between("pier2", "Pier10", "pier1")).toEqual({ kind: "span", choices: listed("pier1", "Pier10", "pier2") });
    expect(between("pier 2", "pier 1")).toEqual({ kind: "text" });
  });

  it("is, for a measure that runs in fractions, a number to write where one is compared with it, and words where the rows between two are asked for: a cut-off falls where a reader puts it, between the values measured", () => {
    const tn = [21.64, 21.103333333333335, 20.936666666666667, 21.27];
    expect(onNumbers({ is: "at-least" }, "tn", tn, { unit: "°C" })).toEqual({ kind: "number", min: 20, max: 22, step: 0.007, hint: "from 20.94 to 21.64 °C, the values of tn here" });
    expect(onNumbers({ is: "between" }, "tn", tn, { unit: "°C" })).toEqual({ kind: "text", hint: "from 20.94 to 21.64 °C, the values of tn here" });
  });

  it("keeps among them what is written there, in its place, even a value the column has not got", () => {
    expect(onYears({ is: "at-least", value: "2000" }, yearly(2007, 2009))).toMatchObject({ choices: listed("2000", "2007", "2008", "2009") });
    expect(onYears({ is: "between", value: "2008 2030" }, yearly(2007, 2009))).toMatchObject({ choices: listed("2007", "2008", "2009", "2030") });
  });

  it("is a number in the column's range where there are too many values to list, saying where they run, and what in, whatever the column is called", () => {
    expect(onYears({ is: "at-least" }, yearly(1960, 2025))).toEqual({ kind: "number", min: 1960, max: 2025, step: 1, hint: "from 1960 to 2025, the values of year here" });
    const above = keepWith({ column: "tn", is: "above" });
    const tn = resolvedEditor(above, pinOf("keep", "value"), aKit, read, ranOn(yearly(1960, 2025), above.values));
    expect(tn).toMatchObject({ kind: "number", min: 20, max: 27, hint: "from 20 to 26.5 °C, the values of tn here" });
    const counts = Array.from({ length: 50 }, (_, at) => at);
    expect(onNumbers({ is: "at-least" }, "nights", counts, { key: true }), "a name that is no word to make plural").toMatchObject({ hint: "from 0 to 49, the values of nights here" });
    expect(onNumbers({ is: "at-least" }, "from", counts, { key: true })).toMatchObject({ hint: "from 0 to 49, the values of from here" });
  });

  it("is, on the board, a number in the column's range wherever numbers are compared, however few, so that a dial that is a slider stays one", () => {
    expect(onYears({ is: "at-least" }, yearly(2007, 2025), "board")).toEqual({ kind: "number", min: 2007, max: 2025, step: 1 });
    expect(onYears({ is: "between" }, yearly(2007, 2025), "board")).toEqual({ kind: "text" });
  });

  it("is, on the board, one of a few words wherever the filter asks for one of them, where the rows kept start or stop as much as one to be or not to be, as in the node: a dial of the seasons stays a list of them, whatever the filter asks of them", () => {
    const seasons = { kind: "choice", choices: listed("summer", "winter") };
    expect(filtered({ column: "season", is: "equals" }, "board")).toEqual(seasons);
    expect(filtered({ column: "season", is: "at-least" }, "board")).toEqual(seasons);
    expect(filtered({ column: "season", is: "below" }, "board")).toEqual(seasons);
    expect(filtered({ column: "season", is: "between" }, "board"), "a stretch, which a dial cannot turn as one").toEqual({ kind: "text" });
  });

  describe("where a dial on the board turns what the filter asks", () => {
    /** A filter of the years the nights run through, 2000 to 2004, at least one of them. */
    const fromAYear = parseBlueprint("n = nights\nk = keep table: n column: year is: at-least", aKit).blueprint;
    /** The filter's value, offered in the node and on the board, once the blueprint has run. */
    const offered = (blueprint: Blueprint) => {
      const evaluation = evaluateBlueprint(blueprint, aKit, { read });
      const keep = blueprint.nodes.find((node) => node.id === "k")!;
      return (["node", "board"] as const).map((at) => resolvedEditor(keep, pinOf("keep", "value"), aKit, read, evaluation, at));
    };
    /** A dial standing on the board, holding a value, wired over what was written on one of the filter's inputs. */
    const wiredOver = (blueprint: Blueprint, pin: string, value: string) =>
      withWire({ ...blueprint, nodes: [...blueprint.nodes, { id: "d", kind: "dial", x: 0, y: 0, values: { value } }] }, { from: { node: "d", pin: "value" }, to: { node: "k", pin } });

    it("is offered as the test the dial hands asks, once the test is put on the board, which writes it on the dial and on the filter no longer: an end among the years, a list in the node and a slider on the board", () => {
      const put = withDial(fromAYear, aKit, "k", "is", undefined, { x: 0, y: 0 });
      expect(put?.blueprint.nodes.find((node) => node.id === "k")?.values, "the test is the dial's").toEqual({ column: "year" });
      expect(offered(put!.blueprint).map((editor) => editor.kind)).toEqual(["choice", "number"]);
    });

    it("is offered as the test and the column the dial hands ask, not as what was written on the filter before a wire was drawn over it, which no run reads", () => {
      expect(offered(wiredOver(fromAYear, "is", "equals")).map((editor) => editor.kind), "one year to be or not to be").toEqual(["choice", "choice"]);
      const ofNights = wiredOver(parseBlueprint("n = nights\nk = keep table: n column: year is: at-most", aKit).blueprint, "column", "nights");
      expect(offered(ofNights)).toEqual([
        { kind: "choice", choices: listed("10", "12", "14", "16", "18"), hint: "from 10 to 18 nights, the values of nights here" },
        { kind: "number", min: 10, max: 18, step: 1 },
      ]);
    });
  });

  it("is one of the values of the column the filter took for itself, where it was given none", () => {
    const { blueprint } = parseBlueprint("n = nights\nk = keep table: n is: at-least", aKit);
    const evaluation = evaluateBlueprint(blueprint, aKit, { read });
    expect(resolvedEditor(blueprint.nodes[1]!, pinOf("keep", "value"), aKit, read, evaluation)).toEqual({ kind: "choice", choices: listed("2000", "2001", "2002", "2003", "2004"), hint: "from 2000 to 2004, the values of year here" });
  });

  it("is words, saying where the column's numbers run, where the filter cannot put a row to its test, which is none there is: the reader who mends it knows where they start", () => {
    const { blueprint } = parseBlueprint("n = nights\nk = keep table: n column: year is: near", aKit);
    const evaluation = evaluateBlueprint(blueprint, aKit, { read });
    expect(evaluation.get("k")).toMatchObject({ state: "failed" });
    expect(resolvedEditor(blueprint.nodes[1]!, pinOf("keep", "value"), aKit, read, evaluation)).toEqual({ kind: "text", hint: "from 2000 to 2004, the values of year here" });
  });

  it("is words where several values are asked for, or some words, or the column is not known yet", () => {
    expect(filtered({ column: "month", is: "one-of" }).kind).toBe("text");
    expect(filtered({ column: "season", is: "contains" }).kind).toBe("text");
    expect(resolvedEditor(keepWith({ column: "season" }), pinOf("keep", "value"), aKit, read)).toEqual({ kind: "text" });
  });
});

describe("an input that depends on a table, where words stand in its place", () => {
  const keep: PlacedNode = { id: "k", kind: "keep", x: 0, y: 0, values: { table: "a year a row", column: "year", is: "at-least" } };

  it("is written as its type takes, and nothing is thrown: the node says to choose where it reads its table from", () => {
    const evaluation = evaluateBlueprint({ nodes: [keep], wires: [] }, aKit, { read });
    expect(footOf(evaluation.get("k"), "keep")).toEqual({ said: "choose where it reads its table from", trouble: true });
    expect(resolvedEditor(keep, pinOf("keep", "value"), aKit, read, evaluation)).toEqual({ kind: "text" });
    expect(resolvedEditor(keep, pinOf("keep", "column"), aKit, read, evaluation)).toEqual({ kind: "choice", choices: [{ value: "year", label: "year" }] });
  });

  it("is written as its type takes where a run was handed what is no table in its place, words, a number, yes, nothing, rows with no columns or columns with no rows: a filter's values and columns are offered from a table only", () => {
    for (const handedAsTable of ["a year a row", 2015, true, null, { rows: [] }, { columns: [{ name: "year", kind: "number" }] }]) {
      const handed: Evaluation = new Map([["k", { state: "failed", inputs: { table: handedAsTable }, message: "", key: [] }]]);
      const said = JSON.stringify(handedAsTable);
      expect(resolvedEditor(keep, pinOf("keep", "value"), aKit, read, handed), said).toEqual({ kind: "text" });
      expect(resolvedEditor(keep, pinOf("keep", "column"), aKit, read, handed), said).toEqual({ kind: "choice", choices: [{ value: "year", label: "year" }] });
    }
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
