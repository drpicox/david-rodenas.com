import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { appliesTo } from "./appliesTo";

/** One season made up small: the years, a row a year, drawn as lines with the trend's line over them, and the trend's change each decade. */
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

describe("the steps a new step would hand what it gives to, put in after another", () => {
  it("are every step that read what it is put after, where it gives the same again: a filter after the years is read by the chart and the trend that read them", () => {
    expect(appliesTo(SEASON, aKit, { node: "years", pin: "table" }, "keep")).toEqual(["lines", "fit"]);
  });

  it("are none for a step that gives something else, a picture or a figure, which is only set beside it", () => {
    expect(appliesTo(SEASON, aKit, { node: "years", pin: "table" }, "bars")).toEqual([]);
    expect(appliesTo(SEASON, aKit, { node: "years", pin: "table" }, "summary")).toEqual([]);
  });

  it("are none where nothing reads what it is put after yet", () => {
    expect(appliesTo(SEASON, aKit, { node: "fit", pin: "per-ten" }, "keep")).toEqual([]);
  });

  it("are none where the step cannot be put there at all: of a kind there is none of, or after an output there is not", () => {
    expect(appliesTo(SEASON, aKit, { node: "years", pin: "table" }, "nosuchkind")).toEqual([]);
    expect(appliesTo(SEASON, aKit, { node: "years", pin: "nothing" }, "keep")).toEqual([]);
  });
});
