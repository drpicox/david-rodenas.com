import { describe, expect, it } from "vitest";
import type { Snapshot } from "./Snapshot";
import { untestedOf } from "./untestedOf";

const PATHS = ["platform/p/run.ts", "platform/p/named.ts", "platform/p/below.ts", "platform/p/Types.ts", "platform/p/named.test.ts"];
const ARROWS: [number, number][] = [
  [1, 2], // named needs below, which no test names
  [4, 1], // the test imports named
  [4, 3], // and its types
];
const snapshot: Snapshot = {
  modules: PATHS.map((path, id) => ({ id, path, lines: 10, test: path.endsWith(".test.ts"), typesOnly: path.endsWith("Types.ts") })),
  dependencies: ARROWS.map(([from, to]) => ({ from, to, typeOnly: false })),
};

describe("the files the ratchet counts as untested", () => {
  const untested = untestedOf(snapshot).map((module) => module.path);

  it("are the files that ship with something to run that no test imports", () => {
    expect(untested).toContain("platform/p/run.ts");
    expect(untested).not.toContain("platform/p/named.ts");
  });

  it("count a file a test only reaches through another, since a test that runs it on the way says nothing of what it should do", () => {
    expect(untested).toContain("platform/p/below.ts");
  });

  it("leave out the tests themselves, and a file of types only, which has nothing to run", () => {
    expect(untested).toEqual(["platform/p/run.ts", "platform/p/below.ts"]);
  });
});
