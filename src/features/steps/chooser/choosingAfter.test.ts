import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { choosingAfter } from "./choosingAfter";

/** One season made up small: the nights from 2000 to 2004, a row a year, drawn as lines with the trend's line over them, and the trend's change each decade. */
const SEASON = parseBlueprint(
  [
    "n = nights",
    "years = group table: n by: year how: mean value: nights",
    'lines "The mean night, year by year" table: years line: fit.line',
    "fit = trend table: years y: nights",
    'readout "Each decade" value: fit.per-ten',
  ].join("\n"),
  aKit,
).blueprint;
const RAN = evaluateBlueprint(SEASON, aKit, { read: () => "" });
const labels = (offers: readonly { readonly label: string }[]) => offers.map((offer) => offer.label);

describe("what can be put in after a step, as a list of steps offers it", () => {
  const choosing = choosingAfter(SEASON, aKit, RAN, "years");
  const keep = choosing.offers().change.find((offer) => offer.label === "Keep some years…");

  it("is offered in two groups, what changes the rows on their way and what only looks at them, and for words typed, only what they name", () => {
    expect(labels(choosing.offers().change)).toContain("Keep some years…");
    expect(labels(choosing.offers().look).length).toBeGreaterThan(0);
    expect(labels(choosing.offers("filter").change)).toEqual(["Keep some years…"]);
    expect(choosing.offers("qqxzq")).toEqual({ change: [], look: [], refused: [] });
  });

  it("asks, of a step that changes the rows, which of the steps that read them it is to hand them on to, by the names a reader knows them by", () => {
    expect(choosing.readers).toEqual([
      { node: "lines", name: "The mean night, year by year" },
      { node: "fit", name: "Each decade" },
    ]);
  });

  it("puts a step in handed on only to the readers chosen, with the value chosen, as one new blueprint, the one open left as it was", () => {
    if (!keep) throw new Error("no Keep some years… after the years");
    const put = choosing.put(keep, ["fit"], { value: "2002" });
    const added = put?.blueprint.nodes.find((node) => node.id === put.node);
    expect(added).toMatchObject({ kind: "keep", values: { column: "year", is: "at-least", value: "2002" } });
    expect(put?.blueprint.wires.filter((wire) => wire.from.node === put.node).map((wire) => wire.to.node)).toEqual(["fit"]);
    expect(SEASON.nodes.some((node) => node.kind === "keep")).toBe(false);
  });

  it("says the values the step asks for, each with what it keeps, and what the answers would be with one chosen, before anything is put in", () => {
    if (!keep) throw new Error("no Keep some years… after the years");
    expect(choosing.values(keep, ["lines", "fit"])?.choices.map((choice) => `${choice.label}: ${choice.gives}`)).toEqual(["2000: all 5 years", "2001: keeps 4 of 5 years", "2002: keeps 3 of 5 years", "2003: keeps 2 of 5 years", "2004: keeps 1 of 5 years"]);
    expect(choosing.answers(keep, ["lines", "fit"], { value: "2004" })).toEqual([{ title: "Each decade" }]);
  });

  it("offers nothing after a step that gives nothing, or that is not there", () => {
    expect(choosingAfter(SEASON, aKit, RAN, "lines").offers()).toEqual({ change: [], look: [], refused: [] });
    expect(choosingAfter(SEASON, aKit, RAN, "gone").readers).toEqual([]);
  });
});

describe("what is offered after a step, each tried before it is put in", () => {
  const choosing = choosingAfter(SEASON, aKit, RAN, "years");
  const offered = (label: string, words?: string) => [...choosing.offers(words).change, ...choosing.offers(words).look].find((offer) => offer.label === label);

  it("leaves out what could not run on the rows it would be handed — a season's mean where there is no month — and says why to words that ask for it", () => {
    expect(labels(choosing.offers().change)).not.toContain("Take from each value the mean of its…");
    expect(choosing.offers("season")).toEqual({ change: [], look: [], refused: [{ label: "Take from each value the mean of its…", cannot: "by: the table has no column month — it has year, nights, rows" }] });
  });

  it("leaves out what would make a step that answers now fail on what it would be handed, which would hold back every answer after it", () => {
    const blueprint = parseBlueprint(['t = your-data text: "year, whole, nights\\n2007, yes, 3\\n2008, yes, 5\\n2009, no, 1"', 'whole = keep "Only the whole years" table: t column: whole is: equals value: yes', "fit = trend table: whole y: nights", 'readout "Each decade" value: fit.per-ten'].join("\n"), aKit).blueprint;
    const after = choosingAfter(blueprint, aKit, evaluateBlueprint(blueprint, aKit, { read: () => "" }), "t");
    expect(labels(after.offers().change)).not.toContain("Group the rows by…");
    expect(after.offers("group").refused).toEqual([{ label: "Group the rows by…", cannot: "Only the whole years would then fail: column: the table has no column whole — it has year, nights, rows" }]);
  });

  it("says what each would give, but for one whose value is chosen from a list, which says it of each value", () => {
    expect(offered("The ten with the most nights")?.gives).toBe("all 5 years");
    expect(offered("Bars of nights, year by year")?.gives).toBe("nights by year, 5 bars");
    expect(offered("Keep some years…")).not.toHaveProperty("gives");
  });

  it("asks for the words a formula is worked out by before it is put in, and tries them as they are written", () => {
    const formula = offered("Add a column called…");
    if (!formula) throw new Error("no formula offered after the years");
    expect(formula.writes).toEqual({ pin: "formula", asks: "Add a column called result, worked out as", hint: expect.any(String) });
    expect(choosing.tried(formula, ["lines", "fit"], { formula: "nights * 2" })).toEqual({ gives: "5 years" });
    expect(choosing.tried(formula, ["lines", "fit"], { formula: "tx - tn" })).toEqual({ cannot: "formula: the table has no column tx — it has year, nights, rows" });
  });

  it("tries what it can as it opens, within a time budget, offering the rest untried, to be tried as one of them is put in", () => {
    let clock = 0;
    const hurried = choosingAfter(SEASON, aKit, RAN, "years", undefined, () => (clock += 60));
    const change = hurried.offers().change;
    expect(change.find((offer) => offer.label === "The ten with the most nights")?.gives).toBe("all 5 years");
    const season = change.find((offer) => offer.label === "Take from each value the mean of its…");
    if (!season) throw new Error("the season's mean is not offered untried");
    expect(season).not.toHaveProperty("gives");
    expect(hurried.tried(season, ["lines", "fit"])).toEqual({ cannot: "by: the table has no column month — it has year, nights, rows" });
  });
});
