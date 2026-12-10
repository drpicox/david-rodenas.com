import { describe, expect, it } from "vitest";
import { type Checkout, hookRootOf } from "./hookRootOf";

const PROJECT = "/Volumes/Projects/site";
const REPOSITORY = `${PROJECT}/.git`;
// The project's checkouts, as git places a folder: the one the session began in, and a worktree for an agent working apart.
const CHECKOUTS: Record<string, Checkout> = {
  [PROJECT]: { top: PROJECT, repository: REPOSITORY },
  [`${PROJECT}/src/platform`]: { top: PROJECT, repository: REPOSITORY },
  [`${PROJECT}/.claude/worktrees/agent-1`]: { top: `${PROJECT}/.claude/worktrees/agent-1`, repository: REPOSITORY },
  [`${PROJECT}/.claude/worktrees/agent-1/content/projects`]: { top: `${PROJECT}/.claude/worktrees/agent-1`, repository: REPOSITORY },
  "/tmp/scratch": { top: "/tmp/scratch", repository: "/tmp/scratch/.git" },
  "/tmp/scratch/content": { top: "/tmp/scratch", repository: "/tmp/scratch/.git" },
};
const checkoutOf = (dir: string) => CHECKOUTS[dir] ?? null;

describe("the checkout a hook of Claude Code checks", () => {
  it("is the one the agent works in, at its top", () => {
    expect(hookRootOf({ cwd: `${PROJECT}/src/platform`, projectDir: PROJECT }, checkoutOf)).toBe(PROJECT);
  });

  it("is a worktree, when the agent works in one: a worktree checks itself, not the checkout the session began in", () => {
    expect(hookRootOf({ cwd: `${PROJECT}/.claude/worktrees/agent-1`, projectDir: PROJECT }, checkoutOf)).toBe(`${PROJECT}/.claude/worktrees/agent-1`);
  });

  it("is the project's, when the agent stepped into another repository, which is not the project's to check", () => {
    expect(hookRootOf({ cwd: "/tmp/scratch", projectDir: PROJECT }, checkoutOf)).toBe(PROJECT);
  });

  it("is the project's, when the agent works in no repository at all, or is not said to work anywhere", () => {
    expect(hookRootOf({ cwd: "/tmp", projectDir: PROJECT }, checkoutOf)).toBe(PROJECT);
    expect(hookRootOf({ projectDir: PROJECT }, checkoutOf)).toBe(PROJECT);
  });

  it("is the one the agent works in, when no project is named", () => {
    expect(hookRootOf({ cwd: "/tmp/scratch" }, checkoutOf)).toBe("/tmp/scratch");
  });

  it("is none, when neither is in a repository: there is nothing to check", () => {
    expect(hookRootOf({ cwd: "/tmp", projectDir: "/tmp" }, checkoutOf)).toBeNull();
    expect(hookRootOf({}, checkoutOf)).toBeNull();
  });

  // A subagent's folder is the session's, and it works in a worktree by the paths of its files: the file it edited is in the checkout it works on.
  it("is the checkout that holds the file an edit was to, when it is one of the project's, wherever the agent stands", () => {
    expect(hookRootOf({ editing: `${PROJECT}/.claude/worktrees/agent-1/content/projects`, cwd: PROJECT, projectDir: PROJECT }, checkoutOf)).toBe(`${PROJECT}/.claude/worktrees/agent-1`);
    expect(hookRootOf({ editing: `${PROJECT}/src/platform`, cwd: `${PROJECT}/.claude/worktrees/agent-1`, projectDir: PROJECT }, checkoutOf)).toBe(PROJECT);
  });

  it("is not the checkout of another repository the file edited stands in, nor taken from a file in no repository: then it is the one the agent works in", () => {
    expect(hookRootOf({ editing: "/tmp/scratch/content", cwd: PROJECT, projectDir: PROJECT }, checkoutOf)).toBe(PROJECT);
    expect(hookRootOf({ editing: "/tmp", cwd: `${PROJECT}/.claude/worktrees/agent-1`, projectDir: PROJECT }, checkoutOf)).toBe(`${PROJECT}/.claude/worktrees/agent-1`);
  });

  it("is no checkout at all, when the agent works in none and the project is named nowhere, whatever the file edited", () => {
    expect(hookRootOf({ editing: "/tmp/scratch/content", cwd: "/tmp" }, checkoutOf)).toBeNull();
  });
});
