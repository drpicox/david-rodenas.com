import { describe, expect, it } from "vitest";
import { aKit } from "./aKit";
import { emptiedBy } from "./emptiedBy";
import { evaluateBlueprint } from "./evaluateBlueprint";
import { type Kit, kitOf } from "./kitOf";
import type { NodeKind } from "./NodeKind";
import { parseBlueprint } from "./parseBlueprint";

const emptied = (lines: readonly string[], picture: string, kit: Kit = aKit) => {
  const { blueprint } = parseBlueprint(lines.join("\n"), kit);
  return emptiedBy(blueprint, kit, evaluateBlueprint(blueprint, kit, { read: () => "" }), picture);
};

/** A picture of two tables side by side, as the recipes' cross of one with the other is. */
const pair: NodeKind = {
  name: "pair",
  title: "Pair",
  role: "paint",
  shelf: "Test",
  summary: "two tables drawn side by side",
  inputs: [
    { name: "one", label: "one", type: "table" },
    { name: "other", label: "the other", type: "table" },
  ],
  outputs: [],
  run: () => ({ outputs: {}, painting: { html: "<svg></svg>" } }),
};

/**
 * A picture run with no rows drew empty axes and said nothing: a filter
 * that kept no hour above 24 left the hour the evening is at its highest,
 * month by month, a frame with nothing in it, and no word of why.
 */
describe("the step that left a picture no rows to draw", () => {
  it("is the one that was handed rows and kept none, with how many it was handed, however far back it stands", () => {
    const after = ["n = nights", 'k = keep "From 3000" table: n column: year is: at-least value: 3000'];
    expect(emptied([...after, 'b = bars "Nights" table: k'], "b"), "right before it").toEqual({ node: "k", handed: 5 });
    expect(emptied([...after, 'o = keep "Not 2001" table: k column: year is: differs value: 2001', 'b = bars "Nights" table: o'], "b"), "a step handed none between").toEqual({ node: "k", handed: 5 });
  });

  it("is, of two tables joined, the step that left one side none, rather than the join, which matched nothing to it; and the join where both sides had rows and none matched", () => {
    const nights = ["n = nights", 'k = keep "From 3000" table: n column: year is: at-least value: 3000'];
    expect(emptied([...nights, "j = join left: n right: k", 'b = bars "Nights" table: j'], "b"), "one side left none").toEqual({ node: "k", handed: 5 });
    const apart = ["n = nights", 'early = keep "Before 2002" table: n column: year is: below value: 2002', 'late = keep "From 2004" table: n column: year is: at-least value: 2004'];
    expect(emptied([...apart, "j = join left: early right: late", 'b = bars "Nights" table: j'], "b"), "none matched").toEqual({ node: "j", handed: 2 });
  });

  it("is where the rows come from, where that gives none, handed nothing", () => {
    expect(emptied(['d = your-data text: "year, value"', 'b = bars "Mine" table: d'], "b")).toEqual({ node: "d", handed: 0 });
  });

  it("is none for a picture of two tables where one has rows, which it draws, though a step left the other none", () => {
    const kit = kitOf([...aKit.kinds.values(), pair], [...aKit.types.values()]);
    const lines = ["n = nights", 'k = keep "From 3000" table: n column: year is: at-least value: 3000'];
    expect(emptied([...lines, "p = pair one: n other: k"], "p", kit), "one with rows").toBeUndefined();
    expect(emptied([...lines, "p = pair one: k other: k"], "p", kit), "both left none").toEqual({ node: "k", handed: 5 });
  });

  it("is none for a picture that draws rows, nor for a number, which draws no table", () => {
    expect(emptied(["n = nights", "some = keep table: n column: year is: at-least value: 2003", 'b = bars "Nights" table: some'], "b"), "some kept").toBeUndefined();
    expect(emptied(["n = nights", "fit = trend table: n y: nights", 'r = readout "Each decade" value: fit.per-ten'], "r"), "a number").toBeUndefined();
    expect(emptied(["n = nights", 'b = bars "Nights"'], "b"), "a chart handed nothing yet").toBeUndefined();
  });
});
