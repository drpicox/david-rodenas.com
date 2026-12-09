import { describe, expect, it } from "vitest";
import { rulesNoteOf } from "./rulesNoteOf";

describe("what an agent is told of a file the history cannot speak of yet", () => {
  const note = rulesNoteOf("features/lcars/codeOf.ts", false, "new");

  it("says the file is new to the history, and the rules every file keeps", () => {
    expect(note).toMatch(/^features\/lcars\/codeOf\.ts is new to the history; like every file, it keeps what architecture\.test\.ts holds at the commit: /);
    expect(note).toContain("architecture.test.ts");
    expect(note).toContain("one value export, named after the file (codeOf)");
  });

  it("keeps the DOM out of a file outside browser/, and lets one inside it, or the page's first script, touch it", () => {
    expect(note).toContain("the DOM only inside a folder named browser/");
    expect(rulesNoteOf("platform/workbench/browser/Workbench.ts", true, "new")).toContain("being under browser/, it may touch the DOM");
    expect(rulesNoteOf("main.ts", true, "new")).toContain("being the page's first script, it may touch the DOM");
  });

  it("keeps a feature from importing another, and the frame from importing any", () => {
    expect(note).toContain("no import from another feature");
    expect(rulesNoteOf("platform/workbench/Camera.ts", true, "new")).toContain("no import from src/features");
    expect(rulesNoteOf("main.ts", true, "new")).not.toMatch(/no import from/);
  });

  it("warns, when no test imports it yet, that the ratchet's untested count will rise unless one does; and only then", () => {
    expect(note).toContain("No test imports it yet: if it has anything to run, the ratchet's untested count rises unless one does.");
    expect(rulesNoteOf("features/lcars/codeOf.ts", true, "new")).not.toContain("No test imports it");
  });

  it("says, while what the history knows of a file is brought up to date after a commit, that the rules come instead", () => {
    expect(rulesNoteOf("platform/workbench/browser/Workbench.ts", true, "stale")).toMatch(/^What the history knows of platform\/workbench\/browser\/Workbench\.ts is being brought up to date in the background; meanwhile, like every file, it keeps what architecture\.test\.ts holds at the commit: /);
  });
});
