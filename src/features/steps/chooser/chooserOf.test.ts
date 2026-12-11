import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { coreTypes } from "../../../platform/blueprint/coreTypes";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { kitOf } from "../../../platform/blueprint/kitOf";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { chooserOf } from "./chooserOf";

type Facts = Parameters<typeof chooserOf>[4];

/** What a list of steps offers after one output of a blueprint run with the made-up nights, five years of them, by label, in its two groups. */
function offered(lines: readonly string[], node: string, pin: string, facts?: Facts, kit = aKit) {
  const { blueprint } = parseBlueprint(lines.join("\n"), kit);
  const { change, look } = chooserOf(blueprint, kit, evaluateBlueprint(blueprint, kit, { read: () => "" }), { node, pin }, facts);
  return { change: change.map((offer) => offer.label), look: look.map((offer) => offer.label) };
}

describe("what a list of steps offers to put in after a step", () => {
  it("is, after a table, what changes its rows on their way apart from what only looks at them, each said of the column of numbers that is not the key", () => {
    expect(offered(["n = nights"], "n", "table")).toEqual({
      change: ["Keep some years…", "The ten with the most nights", "Sort the rows by…", "Group the rows by…", "Add a column called…", "Take from each value the mean of its…"],
      look: ["Bars of nights, year by year", "Trend of nights", "Summary of nights", "Show the table", "Draw a line of … along…", "Draw a dot for each row, … against…", "Draw a grid of cells, … across and … down", "Measure how nearly … and … go up and down together", "Count how many values of … fall in each of about … bins"],
    });
  });

  it("offers each thing it does once: a kind offered with its columns chosen is not offered again with them blank, which a reader then changes on the step", () => {
    const { change, look } = offered(["n = nights"], "n", "table");
    expect(change.filter((label) => label.startsWith("Keep"))).toEqual(["Keep some years…"]);
    expect(look.filter((label) => label.startsWith("Fit"))).toEqual([]);
  });

  it("never offers what the step after it already does: bars of the same columns, a filter of the same column, a table already shown", () => {
    const { change, look } = offered(["n = nights", "b = bars table: n", "k = keep table: n column: year is: at-least value: 2002", "t = show-table table: n"], "n", "table");
    expect(look).not.toContain("Bars of nights, year by year");
    expect(look).not.toContain("Show the table");
    expect(look).not.toContain("Show the first … rows of the table");
    expect(look).toContain("Trend of nights");
    expect(change).not.toContain("Keep some years…");
  });

  it("offers a filter blank where the one it would offer is already done, for a reader who wants another", () => {
    const { change } = offered(["n = nights", "k = keep table: n column: year is: at-least value: 2002"], "n", "table");
    expect(change).toContain("Keep the rows where…");
    expect(change).not.toContain("Keep some years…");
  });

  it("offers what the step after it does on other columns, which it does not do yet", () => {
    expect(offered(["n = nights", "b = bars table: n x: year y: year"], "n", "table").look).toContain("Bars of nights, year by year");
  });

  it("reads what a step after it does off the columns it ran on, where nothing is written on it: bars of whatever comes first are not bars of each year", () => {
    const nights = aKit.kinds.get("nights");
    if (!nights) throw new Error("no nights");
    const upside = { ...nights, name: "upside", run: () => ({ outputs: { table: { columns: [{ name: "nights", kind: "number" as const }, { name: "year", kind: "number" as const, key: true }], rows: [{ nights: 3, year: 2000 }, { nights: 5, year: 2001 }] } } }) };
    const kit = kitOf([...aKit.kinds.values(), upside], coreTypes);
    expect(offered(["u = upside", "b = bars table: u"], "u", "table", {}, kit).look).toContain("Bars of nights, year by year");
  });

  it("offers a join with a table standing apart, whatever a join after it already joins it with", () => {
    const { change } = offered(["a = nights", "c = nights from: 1990", 'b = nights "The others" from: 1995', "j = join left: a right: c"], "a", "table");
    expect(change).toContain("Join with The others");
  });

  it("is, after a figure, the figure among the answers; and nothing that changes rows, which a figure has none of", () => {
    expect(offered(["n = nights", "fit = trend table: n y: nights"], "fit", "per-ten")).toEqual({ change: [], look: ["On the board: for each ten"] });
    expect(offered(["n = nights", "fit = trend table: n y: nights", 'readout "Each decade" value: fit.per-ten'], "fit", "per-ten")).toEqual({ change: [], look: [] });
  });

  it("is only what the words typed name, those they name most surely first", () => {
    expect(offered(["n = nights"], "n", "table", { words: "sort" })).toEqual({ change: ["Sort the rows by…"], look: [] });
    expect(offered(["n = nights"], "n", "table", { words: "chart" }).look).toEqual(["Bars of nights, year by year", "Draw a line of … along…", "Draw a dot for each row, … against…", "Draw a grid of cells, … across and … down"]);
    expect(offered(["n = nights"], "n", "table", { words: "average" })).toEqual({ change: ["Group the rows by…"], look: ["Summary of nights"] });
  });

  it("offers, by the words typed, a step that needs a second table, which is otherwise offered only with one beside it", () => {
    expect(offered(["n = nights"], "n", "table").change).not.toContain("Set the rows of … beside those of … that agree with them");
    expect(offered(["n = nights"], "n", "table", { words: "join" }).change).toEqual(["Set the rows of … beside those of … that agree with them"]);
  });

  it("offers a step that asks for words a hand writes on it, blank, for the reader to write them", () => {
    const sort = aKit.kinds.get("sort");
    if (!sort) throw new Error("no sort");
    const kit = kitOf([...aKit.kinds.values(), { ...sort, name: "label", title: "Label", sentence: "Label the rows {tag}", inputs: [{ name: "table", label: "table", type: "table" }, { name: "tag", label: "tag", type: "text" }] }], coreTypes);
    expect(offered(["n = nights"], "n", "table", {}, kit).change).toContain("Label the rows…");
  });

  /** Cut at its first blank, a sentence often stops before what the step does: Measure how nearly…, Take from each value…, Show the first…. */
  it("offers a kind blank by the first part of its sentence, what is to be chosen said as …, so that it says what the step does", () => {
    const { change, look } = offered(["n = nights"], "n", "table");
    expect(change).toContain("Take from each value the mean of its…");
    expect(look).toContain("Measure how nearly … and … go up and down together");
    expect(look).toContain("Count how many values of … fall in each of about … bins");
  });

  /** A choice starts at one of its values, which a step put in says: Keep the rows with the most …, 10 of them. Said as …, the words it holds would be lost in the … of what follows it, the rows with the… */
  it("offers a kind blank saying a choice its words go on past as the step put in starts it, and one they end on as still to be chosen", () => {
    expect(offered(["n = nights", "t = top table: n by: nights"], "n", "table").change).toContain("Keep the rows with the most…");
    const sort = aKit.kinds.get("sort");
    if (!sort) throw new Error("no sort");
    const kit = kitOf(
      [
        ...aKit.kinds.values(),
        { ...sort, name: "order", title: "Order", sentence: "Put the rows in {order} order of {by}" },
        { ...sort, name: "lay", title: "Lay", sentence: "Lay the rows out by {by} in {order} order" },
        { ...sort, name: "turn", title: "Turn", sentence: "Turn the rows to run {by} {order}" },
      ],
      coreTypes,
    );
    expect(offered(["n = nights"], "n", "table", {}, kit).change).toEqual(expect.arrayContaining(["Put the rows in rising order of…", "Lay the rows out by … in rising order", "Turn the rows to run…"]));
  });

  it("offers a kind blank by its title where its sentence opens with what is to be chosen, or it has none", () => {
    const sort = aKit.kinds.get("sort");
    if (!sort) throw new Error("no sort");
    const kit = kitOf([...aKit.kinds.values(), { ...sort, name: "pick", title: "Pick", sentence: "Pick {by} rows" }, { ...sort, name: "mix", title: "Mix", sentence: undefined }], coreTypes);
    expect(offered(["n = nights"], "n", "table", {}, kit).change).toEqual(expect.arrayContaining(["Pick…", "Mix…"]));
    expect(offered(["n = nights", "fit = trend table: n y: nights"], "fit", "slope").look).toEqual(["On the board: for each one"]);
  });

  it("offers a kind blank by the whole of its sentence where nothing in it is to be chosen", () => {
    const sort = aKit.kinds.get("sort");
    if (!sort) throw new Error("no sort");
    const kit = kitOf([...aKit.kinds.values(), { ...sort, name: "flip", title: "Flip", sentence: "Turn the rows upside down, the last first[, by {by}]" }], coreTypes);
    expect(offered(["n = nights"], "n", "table", {}, kit).change).toContain("Turn the rows upside down, the last first");
  });

  /** A program on the board takes figures as the settings it runs with, every one of which starts at a value of its own: a trend's change each decade made the acceleration of a rocket would be a picture of nothing. */
  it("never offers after a figure a kind whose first input is a setting it starts with, rather than what it works on", () => {
    const readout = aKit.kinds.get("readout");
    if (!readout) throw new Error("no readout");
    const kit = kitOf([...aKit.kinds.values(), { ...readout, name: "rocket", title: "Rocket", sentence: undefined, inputs: [{ name: "acceleration", label: "acceleration", type: "number", initial: 1 }] }], coreTypes);
    expect(offered(["n = nights", "fit = trend table: n y: nights"], "fit", "slope", {}, kit).look).toEqual(["On the board: for each one"]);
  });

  /** The canvas offers eight things at most after a step, and a step that gives nine figures has one offered nothing: a number showing it is no less already there. */
  it("offers no number after a figure that a number already shows, though the canvas offered none", () => {
    const summary = aKit.kinds.get("summary");
    if (!summary) throw new Error("no summary");
    const outputs = Array.from({ length: 9 }, (_, at) => ({ name: `f${at + 1}`, label: `figure ${at + 1}`, type: "number" }));
    const nine = { ...summary, name: "nine", title: "Nine", outputs, run: () => ({ outputs: Object.fromEntries(outputs.map((pin, at) => [pin.name, at])) }) };
    const readout = aKit.kinds.get("readout");
    if (!readout) throw new Error("no readout");
    const kit = kitOf([...aKit.kinds.values(), nine, { ...readout, name: "gauge", title: "Gauge", summary: "A needle that points at a figure.", words: ["needle"], sentence: "Point a needle at {value}" }], coreTypes);
    expect(offered(["n = nights", "s = nine table: n"], "s", "f9", {}, kit).look).toEqual(["Number…", "Point a needle at…"]);
    // A picture of another kind shows it otherwise: a number is still to be offered.
    expect(offered(["n = nights", "s = nine table: n", 'gauge "A needle" value: s.f9'], "s", "f9", {}, kit).look).toEqual(["Number…"]);
    expect(offered(["n = nights", "s = nine table: n", 'readout "The ninth" value: s.f9'], "s", "f9", {}, kit).look).toEqual(["Point a needle at…"]);
    expect(offered(["n = nights", "s = nine table: n", 'readout "The ninth" value: s.f9'], "s", "f9", { words: "number" }, kit).look).toEqual([]);
    expect(offered(["n = nights", "s = nine table: n"], "s", "f9", { words: "number" }, kit).look).toEqual(["Number…"]);
  });

  /** A step after it that has not run yet, and has nothing written on it, will settle on columns of its own: it is no other column than the offer's. */
  it("never offers what a step after it that names no column already is, though it has not run yet", () => {
    const { blueprint } = parseBlueprint(["n = nights", "b = bars table: n"].join("\n"), aKit);
    const ran = new Map(evaluateBlueprint(blueprint, aKit, { read: () => "" })).set("b", { state: "waiting", path: "/data/somewhere.json" });
    expect(chooserOf(blueprint, aKit, ran, { node: "n", pin: "table" }).look.map((offer) => offer.label)).not.toContain("Bars of nights, year by year");
  });

  it("offers what the canvas offers of a kind on trial only while its trial is on", () => {
    const kit = kitOf([...aKit.kinds.values()].map((kind) => (kind.name === "summary" ? { ...kind, flag: "sums" } : kind)), coreTypes);
    expect(offered(["n = nights"], "n", "table", {}, kit).look.filter((label) => label.startsWith("Sum"))).toEqual([]);
    expect(offered(["n = nights"], "n", "table", { isOn: (flag) => flag === "sums" }, kit).look).toContain("Summary of nights");
  });

  it("offers a kind on trial only while its trial is on", () => {
    const sort = aKit.kinds.get("sort");
    if (!sort) throw new Error("no sort");
    const kit = kitOf([...aKit.kinds.values(), { ...sort, name: "shuffle", title: "Shuffle", flag: "shuffle", sentence: "Shuffle the rows by {by}" }], coreTypes);
    expect(offered(["n = nights"], "n", "table", {}, kit).change).not.toContain("Shuffle the rows by…");
    expect(offered(["n = nights"], "n", "table", { isOn: (flag) => flag === "shuffle" }, kit).change).toContain("Shuffle the rows by…");
  });

  it("is nothing after a setting, turned on the board, after a picture, which gives nothing, nor after what is not there", () => {
    const none = { change: [], look: [] };
    expect(offered(['d = dial value: 3', "n = nights"], "d", "value")).toEqual(none);
    expect(offered(["n = nights", "b = bars table: n"], "b", "table")).toEqual(none);
    expect(offered(["n = nights"], "n", "nothing")).toEqual(none);
    expect(offered(["n = nights"], "gone", "table")).toEqual(none);
  });
});
