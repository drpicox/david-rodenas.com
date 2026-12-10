import { describe, expect, it } from "vitest";
import { againstStabilityOf } from "./againstStabilityOf";
import { arrowsAgainstStabilityOf } from "./arrowsAgainstStabilityOf";
import { boxLinksOf } from "./boxLinksOf";
import type { Snapshot } from "./Snapshot";
import { stabilityOf } from "./stabilityOf";

const PATHS = ["platform/stable/s.ts", "platform/unstable/u.ts", "platform/base/x.ts", "features/f/f1.ts", "features/g/g1.ts", "features/allFeatures.ts", "main.ts", "features/g/g2.ts"];
const ARROWS: [number, number][] = [
  [0, 1], // the stable box needs the unstable one: against the rule
  [1, 2],
  [3, 0],
  [4, 0],
  [7, 0],
  [5, 3],
  [5, 4], // the list of features needs a feature less stable than itself: against the rule, and its job
  [6, 5],
];
const snapshot: Snapshot = {
  modules: PATHS.map((path, id) => ({ id, path, lines: 10, test: false })),
  dependencies: ARROWS.map(([from, to]) => ({ from, to, typeOnly: false })),
};
const named = (arrows: readonly { from: string; to: string }[]) => arrows.map(({ from, to }) => `${from} → ${to}`);

describe("the box arrows against stability that the ratchet holds", () => {
  it("are the arrows from a box to one less stable", () => {
    expect(named(arrowsAgainstStabilityOf(snapshot))).toEqual(["platform/stable → platform/unstable"]);
  });

  it("leave out the composition's, which go against the rule too, since the composition has to point at every feature, however unstable", () => {
    expect(named(againstStabilityOf(boxLinksOf(snapshot), stabilityOf(snapshot, [])))).toContain("features/allFeatures.ts → features/g");
    expect(named(arrowsAgainstStabilityOf(snapshot))).not.toContain("features/allFeatures.ts → features/g");
  });
});
