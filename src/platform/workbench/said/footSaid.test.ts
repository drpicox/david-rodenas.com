import { describe, expect, it } from "vitest";
import type { NodeResult } from "../../blueprint/Evaluation";
import { footOf } from "../../blueprint/run/footOf";
import { footSaid } from "./footSaid";
import { workbenchSaid } from "./workbenchSaid";

const results: (NodeResult | undefined)[] = [
  undefined,
  { state: "waiting", path: "/data/x.json" },
  { state: "blocked", by: "n" },
  { state: "blocked", by: "n", fetching: "/data/x.json" },
  { state: "missing", pins: ["table", "x"] },
  { state: "unknown" },
];

describe("the line at a node's foot, as a bench says it", () => {
  it("is, in the canvas's own words, what the blueprint says of every node, the node that holds it back named as the bench names it", () => {
    for (const result of results) expect(footSaid(result, "weather", workbenchSaid, "Nights")).toEqual(footOf(result, "weather", "Nights"));
    expect(footSaid({ state: "blocked", by: "n" }, "bars", workbenchSaid, "Nights").said).toBe("held back by Nights");
  });

  it("says a kind not known in the words it is told, and the rest as the blueprint does: what a node lacks names no part of it", () => {
    const told = { ...workbenchSaid, foot: { unknown: (kind: string) => `no box ${kind}` } };
    expect(footSaid({ state: "unknown" }, "weather", told)).toEqual({ said: "no box weather", trouble: true });
    expect(footSaid({ state: "missing", pins: ["table"] }, "bars", told)).toEqual(footOf({ state: "missing", pins: ["table"] }, "bars"));
  });
});
