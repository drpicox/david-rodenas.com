import { describe, expect, it } from "vitest";
import type { NodeResult } from "../blueprint/Evaluation";
import { footOf } from "../blueprint/footOf";
import { footSaid } from "./footSaid";
import { workbenchSaid } from "./workbenchSaid";

const results: (NodeResult | undefined)[] = [
  undefined,
  { state: "waiting", path: "/data/x.json" },
  { state: "blocked", by: "n" },
  { state: "missing", pins: ["table", "x"] },
  { state: "unknown" },
];

describe("the line at a node's foot, as a bench says it", () => {
  it("is, in the canvas's own words, what the blueprint says of every node", () => {
    for (const result of results) expect(footSaid(result, "weather", workbenchSaid)).toEqual(footOf(result, "weather"));
  });

  it("says what a node lacks, and a kind not known, in the words it is told", () => {
    const told = { ...workbenchSaid, foot: { missing: (pins: readonly string[]) => `connect: ${pins.join(" & ")}`, unknown: (kind: string) => `no box ${kind}` } };
    expect(footSaid({ state: "missing", pins: ["table", "x"] }, "bars", told)).toEqual({ said: "connect: table & x", trouble: true });
    expect(footSaid({ state: "unknown" }, "weather", told)).toEqual({ said: "no box weather", trouble: true });
    expect(footSaid({ state: "blocked", by: "n" }, "bars", told)).toEqual(footOf({ state: "blocked", by: "n" }, "bars"));
  });
});
