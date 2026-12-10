import { describe, expect, it } from "vitest";
import { shapeWorseSaid } from "./shapeWorseSaid";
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
  [5, 4],
  [6, 5],
  [8, 1], // the test imports u
];
/** The source as it stands: 1 arrow against stability, a deepest core of 2, a chain of 5 arrows, 7 files no test imports. */
const snapshot: Snapshot = {
  modules: PATHS.map((path, id) => ({ id, path, lines: 10, test: path.endsWith(".test.ts"), typesOnly: path.endsWith("Types.ts") })),
  dependencies: ARROWS.map(([from, to]) => ({ from, to, typeOnly: false })),
};
/** The same source, as a commit before it held it: without g2, the one file this one added with no test importing it. */
const withoutG2: Snapshot = { modules: snapshot.modules.filter((module) => module.path !== "features/g/g2.ts"), dependencies: snapshot.dependencies.filter(({ from }) => from !== 7) };
/** And as a commit long before that held it: without main.ts either, which came later, as untested as g2. */
const withoutG2OrMain: Snapshot = { modules: withoutG2.modules.filter((module) => module.path !== "main.ts"), dependencies: withoutG2.dependencies.filter(({ from }) => from !== 6) };
const HELD = { againstStability: 1, deepestCore: 2, tallestStack: 5, untested: 7 };
const commits = (...shas: string[]) => shas.map((sha) => ({ sha, date: "2026-12-10T21:00:00+01:00", subject: sha }));

describe("what the ratchet says of a measure that got worse", () => {
  it("says nothing while every measure holds", () => {
    expect(shapeWorseSaid(HELD, snapshot)).toEqual([]);
  });

  it("names the box arrows against stability, the files of the deepest core and the tallest chain from its top, so that nobody has to go looking for the knot", () => {
    expect(shapeWorseSaid({ ...HELD, againstStability: 0, deepestCore: 1, tallestStack: 4 }, snapshot)).toEqual([
      "againstStability: 0 held, 1 now — platform/stable → platform/unstable",
      "deepestCore: 1 held, 2 now — the deepest core, 4 files: features/allFeatures.ts, features/f/f1.ts, features/g/g1.ts, platform/stable/s.ts",
      "tallestStack: 4 held, 5 now — the tallest chain: main.ts → features/allFeatures.ts → features/f/f1.ts → platform/stable/s.ts → platform/unstable/u.ts → platform/base/x.ts",
    ]);
  });

  it("names the files no test imports that the history did not count at the last commit it read before this source, however far it goes", () => {
    const upToTheCommitBefore = { history: { commits: commits("a1", "b2") }, snapshots: [snapshot, withoutG2] };
    const withThisSourceAsOneMore = { history: { commits: commits("a1", "b2", "tree") }, snapshots: [snapshot, withoutG2, snapshot] };
    expect(shapeWorseSaid({ ...HELD, untested: 6 }, snapshot, () => upToTheCommitBefore)).toEqual(["untested: 6 held, 7 now — new since b2: features/g/g2.ts"]);
    expect(shapeWorseSaid({ ...HELD, untested: 6 }, snapshot, () => withThisSourceAsOneMore)).toEqual(["untested: 6 held, 7 now — new since b2: features/g/g2.ts"]);
  });

  // A history goes back to the first commit, which knew another source too: what is new is new since the last commit before this one, not since the first.
  it("counts the files no test imports from the last commit before this source, and not from any older one that also knew another source", () => {
    const longer = { history: { commits: commits("a0", "b2", "tree") }, snapshots: [withoutG2OrMain, withoutG2, snapshot] };
    expect(shapeWorseSaid({ ...HELD, untested: 6 }, snapshot, () => longer)).toEqual(["untested: 6 held, 7 now — new since b2: features/g/g2.ts"]);
  });

  it("names every file no test imports when there is no history, or none that knew another source", () => {
    const all = "features/allFeatures.ts, features/f/f1.ts, features/g/g1.ts, features/g/g2.ts, main.ts, platform/base/x.ts, platform/stable/s.ts";
    expect(shapeWorseSaid({ ...HELD, untested: 6 }, snapshot)).toEqual([`untested: 6 held, 7 now — all of them: ${all}`]);
    expect(shapeWorseSaid({ ...HELD, untested: 6 }, snapshot, () => undefined)).toEqual([`untested: 6 held, 7 now — all of them: ${all}`]);
    expect(shapeWorseSaid({ ...HELD, untested: 6 }, snapshot, () => ({ history: { commits: commits("tree") }, snapshots: [snapshot] }))).toEqual([`untested: 6 held, 7 now — all of them: ${all}`]);
  });

  it("reads the history only to name the files no test imports, since reading it costs", () => {
    let asked = 0;
    shapeWorseSaid({ ...HELD, deepestCore: 1 }, snapshot, () => {
      asked += 1;
      return undefined;
    });
    expect(asked).toBe(0);
  });

  it("names forty at most in a line, and how many more", () => {
    const many: Snapshot = { modules: Array.from({ length: 45 }, (_, id) => ({ id, path: `platform/p/f${String(id).padStart(2, "0")}.ts`, lines: 1, test: false })), dependencies: [] };
    const [said = ""] = shapeWorseSaid({ ...HELD, untested: 44 }, many);
    expect(said).toMatch(/platform\/p\/f39\.ts, and 5 more$/);
    expect(said).not.toContain("f40");
  });
});
