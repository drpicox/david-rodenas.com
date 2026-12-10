import { describe, expect, it } from "vitest";
import { checkPlanOf } from "./checkPlanOf";

// Trees as git names them: what a commit would hold, and what the folder holds.
const COMMITTED = "4b825dc642cb6eb9a060e54bf8d69288fbee4904";
const WORKING = "9d50e2a826b8b2d735d359a47223eab0ef2d642c";
const remembering = (...trees: string[]) => ({ has: (tree: string) => trees.includes(tree) });

describe("where a tree is checked, before it is committed or pushed", () => {
  it("nowhere, when it was found green before: committing it again, amending only the message, or going back to it costs nothing", () => {
    expect(checkPlanOf(COMMITTED, WORKING, remembering(COMMITTED))).toBe("known green");
    expect(checkPlanOf(WORKING, WORKING, remembering(WORKING))).toBe("known green");
  });

  it("where it stands, when it is the working tree: everything in the folder is what is committed", () => {
    expect(checkPlanOf(WORKING, WORKING, remembering())).toBe("in place");
  });

  it("in a copy of itself, when only part of the work is committed: what is left out can neither break it nor mend it", () => {
    expect(checkPlanOf(COMMITTED, WORKING, remembering(WORKING))).toBe("in a copy");
  });

  it("in a copy, when what the folder holds could not be read", () => {
    expect(checkPlanOf(COMMITTED, null, remembering())).toBe("in a copy");
  });
});
