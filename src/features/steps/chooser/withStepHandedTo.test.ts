import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import type { Blueprint, PlacedNode } from "../../../platform/blueprint/Blueprint";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { withStepHandedTo } from "./withStepHandedTo";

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
/** What an input of a node reads, as the node and the output it is wired from. */
const readBy = (blueprint: Blueprint | null, node: string, pin: string) => blueprint?.wires.find((wire) => wire.to.node === node && wire.to.pin === pin)?.from;

describe("a step put in after a table, handed on only to the steps a reader chose of those that read it", () => {
  it("is read by every one chosen, as a step put into the chain is: the chart and the trend both read the years it keeps", () => {
    const put = withStepHandedTo(SEASON, aKit, YEARS, keep, ["lines", "fit"]);
    expect(readBy(put, "keep", "table")).toEqual(YEARS);
    expect(readBy(put, "lines", "table")).toEqual({ node: "keep", pin: "table" });
    expect(readBy(put, "fit", "table")).toEqual({ node: "keep", pin: "table" });
  });

  it("leaves a step not chosen reading what it read: the chart on every year, the trend on the years kept", () => {
    const put = withStepHandedTo(SEASON, aKit, YEARS, keep, ["fit"]);
    expect(readBy(put, "lines", "table")).toEqual(YEARS);
    expect(readBy(put, "fit", "table")).toEqual({ node: "keep", pin: "table" });
    expect(put?.wires).toHaveLength(SEASON.wires.length + 1);
  });

  it("stands beside what it is put after where none is chosen, read by nothing, and everything else as it was", () => {
    const put = withStepHandedTo(SEASON, aKit, YEARS, keep, []);
    expect(put?.wires).toEqual([...SEASON.wires, { from: YEARS, to: { node: "keep", pin: "table" } }]);
    expect(put?.nodes.at(-1)).toEqual(keep);
  });

  it("puts nothing in where the step cannot follow the table at all: of a kind there is none of, or after an output there is not", () => {
    expect(withStepHandedTo(SEASON, aKit, YEARS, { ...keep, kind: "no-such-kind" }, ["fit"])).toBeNull();
    expect(withStepHandedTo(SEASON, aKit, { node: "years", pin: "nothing" }, keep, ["fit"])).toBeNull();
  });
});
