import { describe, expect, it } from "vitest";
import { aKit } from "../../platform/blueprint/aKit";
import type { Blueprint } from "../../platform/blueprint/Blueprint";
import { parseBlueprint } from "../../platform/blueprint/text/parseBlueprint";
import { handsOnTo } from "./handsOnTo";
import { withoutReader } from "./withoutReader";
import { withStepHandedTo } from "./chooser/withStepHandedTo";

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
/** A filter a reader put in after the years, which the chart and the trend both read. */
const KEPT = withStepHandedTo(SEASON, aKit, { node: "years", pin: "table" }, { id: "keep", kind: "keep", x: 0, y: 0, values: { column: "year", is: "at-least", value: 2002 } }, ["lines", "fit"]) as Blueprint;

describe("the steps a step hands what it gives on to", () => {
  it("are each step that reads it, by the name a reader knows it by, with the blueprint it is taken off in, one edit: the chart, and the trend by its change each decade", () => {
    expect(handsOnTo(KEPT, aKit, "keep")).toEqual([
      { node: "lines", name: "The mean night, year by year", off: withoutReader(KEPT, aKit, "keep", "lines") },
      { node: "fit", name: "Each decade", off: withoutReader(KEPT, aKit, "keep", "fit") },
    ]);
  });

  it("are none for a step that hands on no rows, though something reads it: a trend, whose figure only shows it", () => {
    expect(handsOnTo(KEPT, aKit, "fit")).toEqual([]);
    expect(handsOnTo(KEPT, aKit, "lines")).toEqual([]);
  });

  it("are none once nothing reads it", () => {
    expect(handsOnTo(withStepHandedTo(SEASON, aKit, { node: "years", pin: "table" }, { id: "keep", kind: "keep", x: 0, y: 0, values: {} }, []) as Blueprint, aKit, "keep")).toEqual([]);
  });
});
