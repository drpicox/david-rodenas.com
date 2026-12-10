import { describe, expect, it } from "vitest";
import { workingTreeSaid } from "./workingTreeSaid";

const TREE = "9d50e2a826b8b2d735d359a47223eab0ef2d642c";
const OTHER = "1ac016b45c7f78685bb1ac1e62009c875138e6c5";
const RED = "The type check is red:\nsrc/main.ts(3,7): error TS2322: Type 'string' is not assignable to type 'number'.\nmore";

describe("how the working tree stands, as a session is told when it starts, from what the checks remember", () => {
  it("is known green, when it was found green", () => {
    expect(workingTreeSaid({ tree: TREE, atHead: false, green: true })).toContain("The working tree is known green");
  });

  it("is known red, with what was red, when the last check of it was red", () => {
    const said = workingTreeSaid({ tree: TREE, atHead: false, green: false, red: { tree: TREE, red: RED } });
    expect(said).toContain("The working tree is known red");
    expect(said).toContain("The type check is red: src/main.ts(3,7): error TS2322");
    expect(said).not.toContain("more");
  });

  it("is unchecked, when nothing is remembered of it: a red of another tree says nothing of this one", () => {
    expect(workingTreeSaid({ tree: TREE, atHead: false, green: false, red: { tree: OTHER, red: RED } })).toContain("The working tree has not been checked");
  });

  it("says when it holds nothing that is not committed", () => {
    expect(workingTreeSaid({ tree: TREE, atHead: true, green: true })).toContain("The working tree, the same as HEAD's, is known green");
  });

  it("names the tree, as git does, in short", () => {
    expect(workingTreeSaid({ tree: TREE, atHead: false, green: true })).toContain("9d50e2a");
  });
});
