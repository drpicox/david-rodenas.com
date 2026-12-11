import { describe, expect, it } from "vitest";
import { aKit } from "../../platform/blueprint/aKit";
import type { Blueprint, PlacedNode } from "../../platform/blueprint/Blueprint";
import { parseBlueprint } from "../../platform/blueprint/text/parseBlueprint";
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
const YEARS = { node: "years", pin: "table" };
const keep: PlacedNode = { id: "keep", kind: "keep", x: 0, y: 0, values: { column: "year", is: "at-least", value: 2002 } };
/** A filter a reader put in after the years, which the chart and the trend both read. */
const KEPT = withStepHandedTo(SEASON, aKit, YEARS, keep, ["lines", "fit"]) as Blueprint;
const readBy = (blueprint: Blueprint | null, node: string, pin: string) => blueprint?.wires.find((wire) => wire.to.node === node && wire.to.pin === pin)?.from;

describe("a step taken off one of the steps that read it", () => {
  it("leaves that one reading again what the step was handed, and the rest reading the step: the chart on every year, the trend on the years kept", () => {
    const off = withoutReader(KEPT, aKit, "keep", "lines");
    expect(readBy(off, "lines", "table")).toEqual(YEARS);
    expect(readBy(off, "fit", "table")).toEqual({ node: "keep", pin: "table" });
    expect(off?.nodes).toEqual(KEPT.nodes);
  });

  it("taken off each that read it, leaves it read by nothing, as though it had been set beside", () => {
    const off = withoutReader(withoutReader(KEPT, aKit, "keep", "lines") as Blueprint, aKit, "keep", "fit");
    expect(off).toEqual(withStepHandedTo(SEASON, aKit, YEARS, keep, []));
  });

  it("cannot be done for a step that does not read it, nor where nothing the step is handed fits what the reader takes: a figure shown of a trend, which no table fits", () => {
    expect(withoutReader(KEPT, aKit, "keep", "n")).toBeNull();
    expect(withoutReader(KEPT, aKit, "fit", "readout")).toBeNull();
  });
});
