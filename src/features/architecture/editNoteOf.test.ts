import { describe, expect, it } from "vitest";
import { editNoteOf } from "./editNoteOf";
import { encodeHistory } from "./encodeHistory";
import { readHistory } from "./readHistory";

const file = (path: string) => ({ path, lines: 10, test: path.endsWith(".test.ts"), typesOnly: false });
const needs = (from: string, to: string) => ({ from, to, typeOnly: false });
const PATHS = ["platform/page/page.ts", "platform/browser/term.ts", "platform/browser/nav.ts", "platform/browser/contract.test.ts"];
// nav needs page; the page and the terminal have no arrow between them, and a test holds the page and the navigation.
const graph = { modules: PATHS.map(file), dependencies: [needs("platform/browser/nav.ts", "platform/page/page.ts"), needs("platform/browser/contract.test.ts", "platform/page/page.ts"), needs("platform/browser/contract.test.ts", "platform/browser/nav.ts")] };
const step = (sha: string, day: number, touched: string[]) => ({ commit: { sha, date: `2026-09-0${day}T10:00:00+02:00`, subject: sha }, graph, renamed: [], touched });
const STEPS = [step("aaaaaaa", 1, []), step("bbbbbbb", 2, PATHS.slice(0, 3)), step("ccccccc", 3, PATHS.slice(0, 3)), step("ddddddd", 4, ["platform/page/page.ts"])];
const read = readHistory(JSON.stringify(encodeHistory(STEPS)));

describe("what an agent is told of a file it has just edited", () => {
  const noteOf = editNoteOf(read);
  const note = noteOf("platform/page/page.ts") ?? "";

  it("says how often the file changed, as far as the history goes", () => {
    expect(note).toContain("platform/page/page.ts changed 3 times");
    expect(note).toContain("in the history to ddddddd.");
  });

  it("names what it usually changes with, and says of each one with no arrow whether a test holds the two", () => {
    expect(note).toContain("term.ts 2× (no arrow joins them, and no test imports both)");
    expect(note).toContain("nav.ts 2×");
    expect(note).not.toContain("nav.ts 2× (no arrow");
  });

  it("says what needs it, how far a change to it could reach, and which tests import it", () => {
    expect(note).toContain("needed by 1 file directly; a change to it could reach 1");
    expect(note).toContain("tests that import it: contract.test.ts");
  });

  it("answers for every file the history knows, from one reading of it", () => {
    expect(noteOf("platform/browser/term.ts")).toContain("platform/browser/term.ts changed 2 times");
    expect(noteOf("platform/browser/term.ts")).toContain("No test imports it.");
  });

  it("says nothing of a file the history does not know yet", () => {
    expect(noteOf("platform/new/new.ts")).toBeNull();
  });

  it("counts what is not committed yet as one more change, and says so, naming the last commit", () => {
    const working = readHistory(JSON.stringify(encodeHistory([...STEPS, { ...step("working", 5, ["platform/page/page.ts"]), commit: { sha: "working", date: "2026-09-05T10:00:00+02:00", subject: "not committed yet" } }])));
    expect(editNoteOf(working)("platform/page/page.ts")).toContain("platform/page/page.ts changed 4 times since it was written, in the history to ddddddd and what is not committed yet.");
  });

  // A sweep, a rename across the source or a rule applied everywhere, says nothing of any file it touches, and the picture's heat and sizes and what changes with what leave it out: counted here, the folder sweeps, one moving the files trendPreview.ts needs and one moving it, made a file nobody had changed since it was written sound changed twice.
  it("leaves out of how often a file changed the sweeps it was in, commits of more than thirty files at once, and says how many it left out", () => {
    const swept = Array.from({ length: 30 }, (_, at) => `platform/swept/file${at}.ts`);
    const wide = { ...graph, modules: [...PATHS, ...swept].map(file) };
    const sweeps = [step("eeeeeee", 5, ["platform/page/page.ts", ...swept]), step("fffffff", 6, ["platform/browser/term.ts", ...swept])];
    const noteOf = editNoteOf(readHistory(JSON.stringify(encodeHistory([...STEPS, ...sweeps].map((each) => ({ ...each, graph: wide }))))));
    expect(noteOf("platform/page/page.ts")).toContain("platform/page/page.ts changed 3 times since it was written, not counting 1 sweep of more than 30 files at once, in the history to fffffff.");
    expect(noteOf("platform/swept/file0.ts")).toContain("platform/swept/file0.ts changed 0 times since it was written, not counting 2 sweeps of more than 30 files at once, in the history to fffffff.");
    expect(noteOf("platform/page/page.ts"), "what it changes with, the sweeps left out as before").toContain("It usually changes with term.ts 2× (no arrow joins them, and no test imports both), nav.ts 2×.");
    expect(noteOf("platform/browser/nav.ts"), "a file no sweep touched").toContain("platform/browser/nav.ts changed 2 times since it was written, in the history to fffffff.");
  });

  it("says the history goes to the last commit when nothing in the source is waiting to be committed", () => {
    const clean = readHistory(JSON.stringify(encodeHistory([...STEPS, { ...step("working", 5, []), commit: { sha: "working", date: "2026-09-05T10:00:00+02:00", subject: "not committed yet" } }])));
    expect(editNoteOf(clean)("platform/page/page.ts")).toContain("platform/page/page.ts changed 3 times since it was written, in the history to ddddddd.");
  });

  it("says nothing at all from a history with no commit in it", () => {
    expect(editNoteOf(readHistory(JSON.stringify(encodeHistory([]))))("platform/page/page.ts")).toBeNull();
  });
});
