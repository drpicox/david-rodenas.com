import { describe, expect, it } from "vitest";
import { contentNoteOf } from "./contentNoteOf";

const ROOT = "/Volumes/Projects/site";
const REPOSITORY = `${ROOT}/.git`;
const WORKTREE = "/tmp/scratch/wt-h";
const asItIs = (path: string) => path;
// The same disk under another name: a home folder's link to where the projects really are.
const throughTheLink = (path: string) => path.replace(/^\/Users\/me\/Projects\//, "/Volumes/Projects/");
/** A disk that holds the files named, and finds nothing else. */
const holding = (...files: string[]) => ({ real: throughTheLink, exists: (path: string) => files.includes(path) });

describe("what an agent is told when it edits a page of the site", () => {
  const note = contentNoteOf({ root: ROOT, repository: REPOSITORY, file: `${ROOT}/content/projects/sea.md` }, holding(`${ROOT}/SOURCES.local.md`));

  it("says to read SOURCES.local.md first, where it is, its rule and what must never be claimed, since nothing goes on a page that is not verified there", () => {
    expect(note).toMatch(/^content\/projects\/sea\.md is a page of the site, and nothing goes on one that is not verified in SOURCES\.local\.md: read it first, at \/Volumes\/Projects\/site\/SOURCES\.local\.md — /);
    expect(note).toContain("its rule, and what must never be claimed");
    expect(note).toContain("write the weaker sentence");
  });

  it("says to ask the claims reviewer before committing, handing it the change and where the sources are, and that nothing career-facing goes out without David's yes", () => {
    expect(note).toContain("Before committing, ask the claims reviewer (the claims-reviewer agent) to check what changed under content/, handing it the diff and where SOURCES.local.md is.");
    expect(note).toContain("Nothing career-facing goes out without David's yes.");
  });

  // Claude Code gives a subagent no tool to start another: told to ask the reviewer, it could only skip it, or push what nobody has read.
  it("tells a subagent, which cannot start the claims reviewer, to check the change itself as the reviewer would, to push no new figure or claim until the reviewer has read it, and to say what it changed, so that the agent that started it asks", () => {
    const toASubagent = contentNoteOf({ root: ROOT, repository: REPOSITORY, file: `${ROOT}/content/projects/sea.md`, subagent: true }, holding(`${ROOT}/SOURCES.local.md`));
    expect(toASubagent).toMatch(/^content\/projects\/sea\.md is a page of the site, and nothing goes on one that is not verified in SOURCES\.local\.md: read it first, at \/Volumes\/Projects\/site\/SOURCES\.local\.md — /);
    expect(toASubagent).not.toContain("Before committing, ask the claims reviewer");
    expect(toASubagent).toContain(
      "You are a subagent, and cannot start another: the agent that started you asks the claims reviewer. Check the change yourself as .claude/agents/claims-reviewer.md does; push no new figure, and no claim but of how the site itself works, before the reviewer has read it; and say in your report what you changed under content/.",
    );
    expect(toASubagent).toContain("Nothing career-facing goes out without David's yes.");
  });

  it("finds the sources, in a worktree, in the checkout that holds the repository, since they are never committed", () => {
    const inAWorktree = contentNoteOf({ root: WORKTREE, repository: REPOSITORY, file: `${WORKTREE}/content/index.md` }, holding(`${ROOT}/SOURCES.local.md`));
    expect(inAWorktree).toMatch(/^content\/index\.md is a page of the site, .* at \/Volumes\/Projects\/site\/SOURCES\.local\.md — /);
  });

  it("says so when the sources are nowhere at hand: no new figure or claim can be verified, so none is written", () => {
    const nowhere = contentNoteOf({ root: WORKTREE, repository: REPOSITORY, file: `${WORKTREE}/content/index.md` }, holding());
    expect(nowhere).toContain("SOURCES.local.md is not committed, and is neither in this checkout nor in the one that holds the repository: no new figure or claim can be verified until it is at hand, so write none.");
    expect(nowhere).toContain("ask the claims reviewer");
  });

  it("is the same page when it was edited through a link to the repository", () => {
    const linked = contentNoteOf({ root: ROOT, repository: REPOSITORY, file: "/Users/me/Projects/site/content/projects/sea.md" }, holding(`${ROOT}/SOURCES.local.md`));
    expect(linked).toBe(note);
  });

  it("is nothing for a file outside content/, or for no file at all", () => {
    const edited = [`${ROOT}/src/main.ts`, `${ROOT}/DECISIONS.md`, `${ROOT}/contents/index.md`, `${ROOT}/content`, "/elsewhere/content/index.md", ""];
    expect(edited.map((file) => contentNoteOf({ root: ROOT, repository: REPOSITORY, file }, { real: asItIs, exists: () => true }))).toEqual([null, null, null, null, null, null]);
  });
});
