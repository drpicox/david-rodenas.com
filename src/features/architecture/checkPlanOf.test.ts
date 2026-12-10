import { describe, expect, it } from "vitest";
import { checkPlanOf } from "./checkPlanOf";

// Trees as git names them: what a commit would hold, and what the folder holds; and the commits they are made on.
const COMMITTED = "4b825dc642cb6eb9a060e54bf8d69288fbee4904";
const WORKING = "9d50e2a826b8b2d735d359a47223eab0ef2d642c";
const HEAD = "c".repeat(40);
const PARENT = "d".repeat(40);
const remembering = (...found: (readonly [on: string, tree: string])[]) => ({ has: (on: string, tree: string) => found.some(([commit, kept]) => commit === on && kept === tree) });

describe("where a tree is checked, before it is committed or pushed", () => {
  it("nowhere, when it was found green on the same commit before: committing it again, or amending only the message, costs nothing", () => {
    expect(checkPlanOf({ on: HEAD, tree: COMMITTED }, WORKING, remembering([HEAD, COMMITTED]))).toBe("known green");
    expect(checkPlanOf({ on: HEAD, tree: WORKING }, WORKING, remembering([HEAD, WORKING]))).toBe("known green");
  });

  it("again, when it was found green only on another commit: a revert, an amend that changes the files, a commit taken onto another line, since the history's checks count what changed since the commit it is made on", () => {
    expect(checkPlanOf({ on: PARENT, tree: WORKING }, WORKING, remembering([HEAD, WORKING]))).toBe("in place");
    expect(checkPlanOf({ on: PARENT, tree: COMMITTED }, WORKING, remembering([HEAD, COMMITTED]))).toBe("in a copy");
  });

  it("where it stands, when it is the working tree: everything in the folder is what is committed", () => {
    expect(checkPlanOf({ on: HEAD, tree: WORKING }, WORKING, remembering())).toBe("in place");
  });

  it("in a copy of itself, when only part of the work is committed: what is left out can neither break it nor mend it", () => {
    expect(checkPlanOf({ on: HEAD, tree: COMMITTED }, WORKING, remembering([HEAD, WORKING]))).toBe("in a copy");
  });

  it("in a copy, when what the folder holds could not be read", () => {
    expect(checkPlanOf({ on: HEAD, tree: COMMITTED }, null, remembering())).toBe("in a copy");
  });
});
