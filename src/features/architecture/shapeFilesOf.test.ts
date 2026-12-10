import { describe, expect, it } from "vitest";
import { shapeFilesOf } from "./shapeFilesOf";
import { shapeOf } from "./shapeOf";
import type { Snapshot } from "./Snapshot";

const PATHS = [
  "platform/stable/s.ts",
  "platform/unstable/u.ts",
  "platform/base/x.ts",
  "features/f/f1.ts",
  "features/g/g1.ts",
  "features/allFeatures.ts",
  "main.ts",
  "features/g/g2.ts",
  "platform/unstable/u.test.ts",
  "platform/base/Types.ts",
];
const ARROWS: [number, number][] = [
  [0, 1], // the stable box needs the unstable one: against the rule
  [1, 2],
  [3, 0],
  [4, 0],
  [7, 0],
  [5, 3],
  [5, 4], // the list of features needs a feature less stable than itself: against the rule, and its job
  [6, 5],
  [8, 1], // the test imports u
];
const snapshot: Snapshot = {
  modules: PATHS.map((path, id) => ({ id, path, lines: 10, test: path.endsWith(".test.ts"), typesOnly: path.endsWith("Types.ts") })),
  dependencies: ARROWS.map(([from, to]) => ({ from, to, typeOnly: false })),
};

describe("what each measure of the shape is made of", () => {
  const files = shapeFilesOf(snapshot);

  it("names the box arrows against stability, leaving out the composition's", () => {
    expect(files.againstStability).toEqual(["platform/stable → platform/unstable"]);
  });

  it("names the files of the deepest core, which hold one another up", () => {
    expect(files.deepestCore).toEqual(["features/allFeatures.ts", "features/f/f1.ts", "features/g/g1.ts", "platform/stable/s.ts"]);
  });

  it("names the tallest chain of what needs what, from its top down to a file that needs nothing, taking the first by name where two are as tall", () => {
    expect(files.tallestStack).toEqual(["main.ts", "features/allFeatures.ts", "features/f/f1.ts", "platform/stable/s.ts", "platform/unstable/u.ts", "platform/base/x.ts"]);
  });

  it("names the files that ship with something to run that no test imports", () => {
    expect(files.untested).toEqual(["features/allFeatures.ts", "features/f/f1.ts", "features/g/g1.ts", "features/g/g2.ts", "main.ts", "platform/base/x.ts", "platform/stable/s.ts"]);
  });

  it("names as many as the ratchet counts: the arrows, the files no test imports, and the arrows of the chain", () => {
    const shape = shapeOf(snapshot);
    expect([files.againstStability.length, files.untested.length, files.tallestStack.length - 1]).toEqual([shape.againstStability, shape.untested, shape.tallestStack]);
  });

  it("names nothing of a source with nothing in it, and a lone file as a chain of no arrows", () => {
    expect(shapeFilesOf({ modules: [], dependencies: [] })).toEqual({ againstStability: [], deepestCore: [], tallestStack: [], untested: [] });
    expect(shapeFilesOf({ modules: [{ id: 0, path: "main.ts", lines: 1, test: false }], dependencies: [] }).tallestStack).toEqual(["main.ts"]);
  });
});
