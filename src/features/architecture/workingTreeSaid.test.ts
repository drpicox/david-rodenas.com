import { describe, expect, it } from "vitest";
import { workingTreeSaid } from "./workingTreeSaid";

const TREE = "9d50e2a826b8b2d735d359a47223eab0ef2d642c";
const OTHER = "1ac016b45c7f78685bb1ac1e62009c875138e6c5";
// HEAD, the commit before it, and what HEAD holds.
const HEAD = { commit: "c".repeat(40), parent: "d".repeat(40), tree: OTHER };
const RED = "The type check is red:\nsrc/main.ts(3,7): error TS2322: Type 'string' is not assignable to type 'number'.\nmore";
const remembering = (...found: (readonly [on: string, tree: string])[]) => ({ has: (on: string, tree: string) => found.some(([commit, kept]) => commit === on && kept === tree) });

describe("how the working tree stands, as a session is told when it starts, from what the checks remember", () => {
  it("is known green, when it was found green as one more commit on HEAD", () => {
    expect(workingTreeSaid({ tree: TREE, head: HEAD, green: remembering([HEAD.commit, TREE]) })).toContain("The working tree is known green");
  });

  it("is known green, when it holds nothing HEAD does not and HEAD was found green as it was committed, on the commit before it", () => {
    const atHead = { ...HEAD, tree: TREE };
    expect(workingTreeSaid({ tree: TREE, head: atHead, green: remembering([HEAD.parent, TREE]) })).toContain("The working tree, the same as HEAD's, is known green");
  });

  it("has not been checked, when its tree was found green only on another commit: the history's checks count what changed since the commit it is made on", () => {
    expect(workingTreeSaid({ tree: TREE, head: HEAD, green: remembering([HEAD.parent, TREE]) })).toContain("The working tree has not been checked");
  });

  it("is known red, with what was red, when the last check of it, on HEAD, was red", () => {
    const said = workingTreeSaid({ tree: TREE, head: HEAD, green: remembering(), red: { on: HEAD.commit, tree: TREE, red: RED } });
    expect(said).toContain("The working tree is known red");
    expect(said).toContain("The type check is red: src/main.ts(3,7): error TS2322");
    expect(said).not.toContain("more");
  });

  it("has not been checked, when the red remembered is of another tree, or of this one on another commit", () => {
    expect(workingTreeSaid({ tree: TREE, head: HEAD, green: remembering(), red: { on: HEAD.commit, tree: OTHER, red: RED } })).toContain("The working tree has not been checked");
    expect(workingTreeSaid({ tree: TREE, head: HEAD, green: remembering(), red: { on: HEAD.parent, tree: TREE, red: RED } })).toContain("The working tree has not been checked");
  });

  it("names the tree, as git does, in short", () => {
    expect(workingTreeSaid({ tree: TREE, head: HEAD, green: remembering([HEAD.commit, TREE]) })).toContain("9d50e2a");
  });
});
