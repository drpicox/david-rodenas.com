import { describe, expect, it } from "vitest";
import { aKit } from "../../platform/blueprint/aKit";
import { coreTypes } from "../../platform/blueprint/coreTypes";
import { evaluateBlueprint } from "../../platform/blueprint/evaluateBlueprint";
import { kitOf } from "../../platform/blueprint/kitOf";
import { parseBlueprint } from "../../platform/blueprint/parseBlueprint";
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
      change: ["Keep some years…", "The ten with the most nights", "Sort the rows by…", "Group the rows by…", "Add a column called…", "Take from each value…"],
      look: ["Bars of nights, year by year", "Trend of nights", "Summary of nights", "Show the table", "Draw a line of…", "Draw a dot for each row…", "Draw a grid of cells…", "Measure how nearly…", "Count how many values of…"],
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
    expect(look).not.toContain("Show the first…");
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
    expect(offered(["n = nights"], "n", "table", { words: "chart" }).look).toEqual(["Bars of nights, year by year", "Draw a line of…", "Draw a dot for each row…", "Draw a grid of cells…"]);
    expect(offered(["n = nights"], "n", "table", { words: "average" })).toEqual({ change: ["Group the rows by…"], look: ["Summary of nights"] });
  });

  it("offers, by the words typed, a step that needs a second table, which is otherwise offered only with one beside it", () => {
    expect(offered(["n = nights"], "n", "table").change).not.toContain("Set the rows of…");
    expect(offered(["n = nights"], "n", "table", { words: "join" }).change).toEqual(["Set the rows of…"]);
  });

  it("offers a step that asks for words a hand writes on it, blank, for the reader to write them", () => {
    const sort = aKit.kinds.get("sort");
    if (!sort) throw new Error("no sort");
    const kit = kitOf([...aKit.kinds.values(), { ...sort, name: "label", title: "Label", sentence: "Label the rows {tag}", inputs: [{ name: "table", label: "table", type: "table" }, { name: "tag", label: "tag", type: "text" }] }], coreTypes);
    expect(offered(["n = nights"], "n", "table", {}, kit).change).toContain("Label the rows…");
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
