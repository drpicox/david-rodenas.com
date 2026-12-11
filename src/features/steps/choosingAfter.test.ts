import { describe, expect, it } from "vitest";
import { aKit } from "../../platform/blueprint/aKit";
import { evaluateBlueprint } from "../../platform/blueprint/evaluateBlueprint";
import { parseBlueprint } from "../../platform/blueprint/parseBlueprint";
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
    expect(choosing.offers("qqxzq")).toEqual({ change: [], look: [] });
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
    expect(choosingAfter(SEASON, aKit, RAN, "lines").offers()).toEqual({ change: [], look: [] });
    expect(choosingAfter(SEASON, aKit, RAN, "gone").readers).toEqual([]);
  });
});
