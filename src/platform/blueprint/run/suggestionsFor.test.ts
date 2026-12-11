import { describe, expect, it } from "vitest";
import { aKit } from "../aKit";
import type { Blueprint, PlacedNode } from "../Blueprint";
import { coreNodes } from "../coreNodes";
import { coreTypes } from "../coreTypes";
import type { Done, Evaluation } from "../Evaluation";
import { kitOf } from "../kitOf";
import type { NodeKind } from "../NodeKind";
import { suggestionsFor } from "./suggestionsFor";
import type { Column, Row, Table } from "../Table";

const done = (outputs: Record<string, unknown>): Done => ({ state: "done", inputs: {}, outputs, settled: {}, said: "", key: [] });
const placed = (id: string, kind = "your-data", title?: string): PlacedNode => ({ id, kind, x: 0, y: 0, values: {}, ...(title && { title }) });
const table = (columns: Column[], rows: Row[] = []): Table => ({ columns, rows, credits: [] });
const year: Column = { name: "year", kind: "number", key: true };
const month: Column = { name: "month", kind: "number", key: true };
const season: Column = { name: "season", kind: "text", key: true };
const hour: Column = { name: "hour", kind: "number", key: true };

/** What is offered after a node that gave a table, alone on the canvas or beside others. */
function after(given: Table, others: Record<string, Table> = {}) {
  const blueprint: Blueprint = { nodes: [placed("a"), ...Object.keys(others).map((id) => placed(id, "your-data", `The ${id}`))], wires: [] };
  const evaluation: Evaluation = new Map([["a", done({ table: given })], ...Object.entries(others).map(([id, other]) => [id, done({ table: other })] as const)]);
  return suggestionsFor(blueprint, "a", aKit, evaluation);
}
const labels = (offered: ReturnType<typeof after>) => offered.map((each) => each.label);
const offer = (offered: ReturnType<typeof after>, label: string) => offered.find((each) => each.label === label);

describe("what is offered to come next", () => {
  it("is, after the years of something, the years measured whole, their bars and their trend", () => {
    const offered = after(table([year, { name: "nights", kind: "number", unit: "nights" }, { name: "whole", kind: "text" }], [{ year: 2024, nights: 30, whole: "yes" }, { year: 2025, nights: 12, whole: "no" }]));
    expect(offered[0]).toEqual({ label: "Only what was measured whole", kind: "keep", from: "table", into: "table", values: { column: "whole", is: "equals", value: "yes" } });
    expect(offer(offered, "Bars of nights, year by year")).toMatchObject({ kind: "bars", values: { x: "year", y: "nights", faded: "whole" } });
    expect(offer(offered, "Trend of nights")).toMatchObject({ kind: "trend", values: { x: "year", y: "nights" } });
  });

  /**
   * What the readers who tried the blueprints looked for after a table, and
   * were never offered: a filter. Each one keeps every row as it is added, so
   * that it changes nothing until a value is chosen from the column's own.
   */
  it("starts, after a table, with keeping some of its rows: some of each key that holds more than one value, a number from its lowest, a word by one to choose", () => {
    const offered = after(
      table(
        [year, hour, season, { name: "no2", kind: "number", unit: "µg/m³" }],
        [
          { year: 2008, hour: 9, season: "winter", no2: 48 },
          { year: 2007, hour: 21, season: "summer", no2: 23 },
        ],
      ),
    );
    expect(offered.slice(0, 3)).toEqual([
      { label: "Keep some years…", kind: "keep", from: "table", into: "table", values: { column: "year", is: "at-least", value: "2007" } },
      { label: "Keep some hours…", kind: "keep", from: "table", into: "table", values: { column: "hour", is: "at-least", value: "9" } },
      { label: "Keep some seasons…", kind: "keep", from: "table", into: "table", values: { column: "season", is: "equals" } },
    ]);
  });

  /**
   * Two ways to keep the same months, one beside the other: the season says
   * which more simply, from a list of four, and a filter of seasons is a
   * column away from one of months. Once one season is kept, its months are
   * what is left to keep some of.
   */
  it("leaves the months to the season where both hold more than one value, and offers them once the season holds one", () => {
    const tn: Column = { name: "tn", kind: "number", unit: "°C" };
    const keeps = (rows: Row[]) => labels(after(table([year, month, season, tn], rows))).filter((label) => label.startsWith("Keep"));
    expect(keeps([{ year: 2007, month: 1, season: "winter", tn: 8 }, { year: 2008, month: 7, season: "summer", tn: 23 }])).toEqual(["Keep some years…", "Keep some seasons…"]);
    expect(keeps([{ year: 2007, month: 7, season: "summer", tn: 22 }, { year: 2007, month: 8, season: "summer", tn: 23 }])).toEqual(["Keep some months…"]);
  });

  /**
   * What the readers of the site's own months were offered before keeping
   * some rows was offered too, and lost when it came first: the season
   * taken out, how the night goes with the rain.
   */
  it("keeps every place of what else is offered after a table for it: keeping some rows comes first, and takes none of the eight", () => {
    const months = table(
      [year, month, season, { name: "tn", kind: "number", unit: "°C" }, { name: "tx", kind: "number", unit: "°C" }, { name: "rain", kind: "number", unit: "mm" }, { name: "whole", kind: "text" }],
      [2007, 2008].flatMap((each) => [{ year: each, month: 1, season: "winter", tn: 8, tx: 14, rain: 40, whole: "yes" }, { year: each, month: 7, season: "summer", tn: 22, tx: 30, rain: 9, whole: each === 2008 ? "no" : "yes" }]),
    );
    expect(labels(after(months))).toEqual([
      "Only what was measured whole",
      "Keep some years…",
      "Keep some seasons…",
      "Heat map of tn: month by year",
      "Trend of tn",
      "Mean of tn by year",
      "Mean of tn by month",
      "Take the season out",
      "Correlation of tn and rain",
      "Scatter: tn against rain",
      "Summary of tn",
    ]);
  });

  it("keeps every row with the filter it offers, numbers and words alike, until a value is chosen", () => {
    const given = table([year, season, { name: "tn", kind: "number" }], [2009, 2007, 2008].map((each, at) => ({ year: each, season: at === 0 ? "winter" : "summer", tn: at })));
    const keep = aKit.kinds.get("keep")!;
    const said = after(given)
      .filter((offered) => offered.kind === "keep")
      .map((offered) => keep.run({ table: given, ...offered.values }, { read: () => "" }).said);
    expect(said).toEqual(["3 of 3 rows", "3 of 3 rows · choose a value"]);
  });

  it("offers no keeping of a key that holds one value only: the season, once one is kept", () => {
    const summers = table([year, season, { name: "tn", kind: "number" }], [2007, 2008].map((each) => ({ year: each, season: "summer", tn: 22 })));
    expect(labels(after(summers)).filter((label) => label.startsWith("Keep"))).toEqual(["Keep some years…"]);
  });

  /** A reader who has just kept some years, and is offered to keep some years again, takes it for the first not having worked. */
  it("offers, after a filter, no keeping of the column it keeps some of, whose value is to be chosen on it, but of another key still", () => {
    const given = table([year, month, { name: "tn", kind: "number" }], [{ year: 2007, month: 1, tn: 8 }, { year: 2008, month: 7, tn: 23 }]);
    const keeping = (column: string, kind = "keep") => labels(suggestionsFor({ nodes: [placed("k", kind)], wires: [] }, "k", aKit, new Map([["k", { ...done({ table: given }), settled: { column } }]]))).filter((label) => label.startsWith("Keep"));
    expect(keeping("year")).toEqual(["Keep some months…"]);
    expect(keeping("month")).toEqual(["Keep some years…"]);
    expect(keeping("year", "sort")).toEqual(["Keep some years…", "Keep some months…"]);
  });

  /**
   * A plural made by rule out of a reader's own name for a column is no word
   * in any language: any, a year in Catalan, became anies; Jahr, Jahrs. A
   * reader's own name is said as it is.
   */
  it("names a key of the site's own tables in the plural, as a person says it, however it is written, and one of a reader's own as it is, in whatever language", () => {
    const keyed = (name: string): Column => ({ name, kind: "text", key: true });
    const names = ["Station", "box", "day", "any", "Jahr"];
    const offered = after(table(names.map(keyed), [0, 1].map((at) => Object.fromEntries(names.map((name) => [name, `${name}${at}`])))));
    expect(labels(offered).slice(0, 5)).toEqual(["Keep some stations…", "Keep some boxes…", "Keep some days…", "Keep some rows by any…", "Keep some rows by Jahr…"]);
  });

  it("offers no keeping of a statistic's table, which says something of the rows and is not rows to keep some of: Sum up's figures", () => {
    const given = table([year, { name: "tn", kind: "number", unit: "°C" }], [{ year: 2007, tn: 21 }, { year: 2008, tn: 23 }]);
    const figures = aKit.kinds.get("summary")!.run({ table: given }, { read: () => "" }).outputs?.["table"] as Table;
    const summed = suggestionsFor({ nodes: [placed("s", "summary")], wires: [] }, "s", aKit, new Map([["s", done({ table: figures })]]));
    expect([figures.columns.filter((column) => column.key).map((column) => column.name), labels(summed).filter((label) => label.startsWith("Keep"))]).toEqual([["figure"], []]);
  });

  it("offers as many as a row has room for across every output of a node: after Sum up, its six figures on the board and two of what its table could become", () => {
    const given = table([year, { name: "tn", kind: "number", unit: "°C" }], [{ year: 2007, tn: 21 }, { year: 2008, tn: 23 }]);
    const { outputs = {} } = aKit.kinds.get("summary")!.run({ table: given }, { read: () => "" });
    const summed = suggestionsFor({ nodes: [placed("s", "summary")], wires: [] }, "s", aKit, new Map([["s", done(outputs)]]));
    expect(labels(summed)).toEqual(["On the board: mean", "On the board: median", "On the board: lowest", "On the board: highest", "On the board: deviation", "On the board: count", "Summary of tn", "The ten with the most tn"]);
  });

  it("offers no keeping of a column named for where something came from or goes to: a stacked row's table, a bin's two ends", () => {
    const bins = table([{ name: "from", kind: "number", key: true }, { name: "to", kind: "number", key: true }, { name: "count", kind: "number" }], [{ from: 0, to: 5, count: 3 }, { from: 5, to: 10, count: 1 }]);
    const stacked = suggestionsFor({ nodes: [placed("s", "stack")], wires: [] }, "s", aKit, new Map([["s", done({ table: bins })]]));
    expect(labels(stacked).filter((label) => label.startsWith("Keep"))).toEqual([]);
  });

  /** What a reader who pasted the years of something was offered: Trend of year, the ten with the most year. */
  it("speaks, after a table pasted with a column of years, of what was measured in them, and not of the years", () => {
    const pasted = aKit.kinds.get("your-data")!.run({ text: "year, value\n2021, 3\n2022, 5\n2023, 4" }, { read: () => "" }).outputs?.["table"] as Table;
    expect(labels(after(pasted))).toEqual(["Keep some years…", "Bars of value, year by year", "Trend of value", "Summary of value", "The ten with the most value", "Show the table"]);
  });

  it("is, after months of many years, a row a year, a heat map, and the season taken out", () => {
    const offered = after(table([year, month, season, { name: "tn", kind: "number", unit: "°C" }], [2007, 2008].flatMap((each) => [{ year: each, month: 1, season: "winter", tn: 8 }, { year: each, month: 7, season: "summer", tn: 22 }])));
    expect(offer(offered, "Heat map of tn: month by year")).toMatchObject({ kind: "heatmap", values: { x: "month", y: "year", value: "tn" } });
    expect(offer(offered, "Mean of tn by year")).toMatchObject({ kind: "group", values: { by: "year", value: "tn", how: "mean" } });
    expect(offer(offered, "Take the season out")).toMatchObject({ kind: "season", values: { by: "month" } });
  });

  it("is, after the hours of every month, their mean an hour and a season, and a heat map of the day", () => {
    const offered = after(table([month, season, hour, { name: "no2", kind: "number", unit: "µg/m³" }], [1, 7].flatMap((each) => [9, 21].map((at) => ({ month: each, season: each === 1 ? "winter" : "summer", hour: at, no2: 30 })))));
    expect(offer(offered, "Mean of no2 by hour and season")).toMatchObject({ kind: "group", values: { by: "hour", and: "season", value: "no2", how: "mean" } });
    expect(offer(offered, "Heat map of no2: month by hour")).toMatchObject({ kind: "heatmap", values: { x: "month", y: "hour", value: "no2" } });
  });

  it("is, after one row an hour and a season, a line a season", () => {
    const offered = after(table([hour, season, { name: "no2", kind: "number", unit: "µg/m³" }]));
    expect(offer(offered, "Lines of no2 along hour, a line a season")).toMatchObject({ kind: "lines", values: { x: "hour", y: "no2", split: "season" } });
  });

  it("is a join with another table on the canvas that shares a key, and how two measures go together", () => {
    const heat = table([year, month, { name: "tx", kind: "number", unit: "°C" }, { name: "rain", kind: "number", unit: "mm" }], [{ year: 2007, month: 1, tx: 14, rain: 40 }, { year: 2008, month: 7, tx: 30, rain: 9 }]);
    const offered = after(heat, { air: table([year, month, { name: "no2", kind: "number", unit: "µg/m³" }]), names: table([{ name: "station", kind: "text", key: true }]) });
    expect(offer(offered, "Join with The air")).toEqual({ label: "Join with The air", kind: "join", from: "table", into: "left", values: {}, also: { from: { node: "air", pin: "table" }, into: "right" } });
    expect(labels(offered)).not.toContain("Join with The names");
    expect(offer(offered, "Correlation of tx and rain")).toMatchObject({ kind: "correlation", values: { x: "rain", y: "tx" } });
  });

  it("joins only tables whose keys hold, or are held by, its own, at most two, those that share most first, after keeping some of its rows and before anything else", () => {
    const monthly = table([year, month, { name: "tx", kind: "number", unit: "°C" }], [{ year: 2024, month: 1, tx: 14 }, { year: 2025, month: 1, tx: 15 }]);
    const offered = after(monthly, { yearly: table([year, { name: "days", kind: "number" }]), same: table([year, month, { name: "no2", kind: "number", unit: "µg/m³" }]), hours: table([month, hour, { name: "no2", kind: "number" }]), more: table([year, { name: "x", kind: "number" }]) });
    expect(labels(offered).filter((label) => label.startsWith("Join"))).toEqual(["Join with The same", "Join with The yearly"]);
    expect(labels(offered).slice(0, 2)).toEqual(["Keep some years…", "Join with The same"]);
  });

  it("never offers to join what is wired to it already, however far along the wires", () => {
    const monthly = table([year, month, { name: "tx", kind: "number", unit: "°C" }]);
    const blueprint: Blueprint = {
      nodes: [placed("a"), placed("b", "keep"), placed("c", "season")],
      wires: [
        { from: { node: "a", pin: "table" }, to: { node: "b", pin: "table" } },
        { from: { node: "b", pin: "table" }, to: { node: "c", pin: "table" } },
      ],
    };
    const evaluation: Evaluation = new Map(["a", "b", "c"].map((id) => [id, done({ table: monthly })]));
    expect(labels(suggestionsFor(blueprint, "a", aKit, evaluation)).filter((label) => label.startsWith("Join"))).toEqual([]);
  });

  it("offers no heat map where three keys would stack in each of its cells", () => {
    expect(labels(after(table([year, month, hour, { name: "no2", kind: "number", unit: "µg/m³" }]))).some((label) => label.startsWith("Heat map"))).toBe(false);
  });

  it("offers first, after a table made of two sources, once some of its rows can be kept, how a measure of one goes with a measure of the other", () => {
    const rows = [2024, 2025].map((each) => ({ year: each, month: 1, tx: 14, rain: 3, no2: 40 }));
    const both: Table = { ...table([year, month, { name: "tx", kind: "number", unit: "°C" }, { name: "rain", kind: "number", unit: "mm" }, { name: "no2", kind: "number", unit: "µg/m³" }], rows), credits: [{ said: "Meteocat." }, { said: "XVPCA." }] };
    const offered = after(both);
    expect(labels(offered).slice(0, 4)).toEqual(["Keep some years…", "Correlation of tx and no2", "Scatter: tx against no2", "Take the season out"]);
  });

  it("sets first, after two sources joined, once some of its rows can be kept, a measure of one against a measure of the other, though both are in degrees", () => {
    const rows = [{ year: 2007, month: 1, tn: 8, rain: 40, sst: 13 }, { year: 2008, month: 7, tn: 22, rain: 9, sst: 25 }];
    const sea: Table = { ...table([year, month, { name: "tn", kind: "number", unit: "°C" }, { name: "rain", kind: "number", unit: "mm" }, { name: "sst", kind: "number", unit: "°C", joined: true }], rows), credits: [{ said: "Meteocat." }, { said: "NOAA." }] };
    expect(labels(after(sea)).slice(0, 3)).toEqual(["Keep some years…", "Keep some months…", "Correlation of tn and sst"]);
  });

  it("is, after the season taken out, the years taken out too, and never the season again", () => {
    const blueprint: Blueprint = { nodes: [{ ...placed("s", "season"), values: { by: "month" } }], wires: [] };
    const offered = suggestionsFor(blueprint, "s", aKit, new Map([["s", done({ table: table([year, month, { name: "tn", kind: "number", unit: "°C" }]) })]]));
    expect(offer(offered, "Take the years out too")).toMatchObject({ kind: "season", values: { by: "year" } });
    expect(labels(offered)).not.toContain("Take the season out");
  });

  it("is, after a number, the number on the board", () => {
    const blueprint: Blueprint = { nodes: [placed("t", "trend")], wires: [] };
    const offered = suggestionsFor(blueprint, "t", aKit, new Map([["t", done({ "per-ten": 2, slope: 0.2, change: 4 })]]));
    expect(offered[0]).toEqual({ label: "On the board: for each ten", kind: "readout", from: "per-ten", into: "value", values: {} });
  });

  it("is, after what only some kinds take, those kinds, the pictures first", () => {
    const thing = { name: "thing", label: "a thing", colour: "--x", describe: () => "a thing" };
    const maker: NodeKind = { name: "maker", title: "Maker", role: "source", shelf: "Things", summary: "", inputs: [], outputs: [{ name: "made", label: "made", type: "thing" }], run: () => ({}) };
    const drawer: NodeKind = { name: "drawer", title: "Draw a thing", role: "paint", shelf: "Things", summary: "", inputs: [{ name: "it", label: "it", type: "thing" }], outputs: [], run: () => ({}) };
    const changer: NodeKind = { ...drawer, name: "changer", title: "Change a thing", role: "step", outputs: [{ name: "made", label: "made", type: "thing" }] };
    const kit = kitOf([...coreNodes, maker, changer, drawer], [...coreTypes, thing]);
    const offered = suggestionsFor({ nodes: [placed("m", "maker")], wires: [] }, "m", kit, new Map([["m", done({ made: {} })]]));
    expect(offered).toEqual([
      { label: "Draw a thing", kind: "drawer", from: "made", into: "it", values: {} },
      { label: "Change a thing", kind: "changer", from: "made", into: "it", values: {} },
    ]);
  });

  it("is nothing after an output its last run did not give: a node that became another kind since", () => {
    expect(suggestionsFor({ nodes: [placed("a")], wires: [] }, "a", aKit, new Map([["a", done({ value: 3 })]]))).toEqual([]);
  });

  it("is nothing for a node that has not run", () => {
    expect(suggestionsFor({ nodes: [placed("a")], wires: [] }, "a", aKit, new Map())).toEqual([]);
  });
});
