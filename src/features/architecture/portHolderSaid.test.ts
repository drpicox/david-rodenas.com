import { describe, expect, it } from "vitest";
import { portHolderSaid } from "./portHolderSaid";

const ROOT = "/Volumes/Projects/site";
const WORKTREE = `${ROOT}/.claude/worktrees/agent-1`;
// The repository's checkouts, as git lists them: the first is the one the project began in.
const CHECKOUTS = [ROOT, WORKTREE];

describe("who holds the port the dev server is kept on, as a session is told when it starts", () => {
  it("is this repository's dev server, when the program holding it runs in this checkout", () => {
    const said = portHolderSaid(5180, { pid: 99361, command: `node ${ROOT}/node_modules/.bin/vite --port 5180 --strictPort`, cwd: ROOT }, ROOT, CHECKOUTS);
    expect(said).toContain("Port 5180 is held by this repository's dev server");
    expect(said).toContain("pid 99361");
  });

  it("is this repository's dev server in another checkout, when it runs there: it serves that checkout's files, not these", () => {
    const said = portHolderSaid(5180, { pid: 99361, command: "vite", cwd: ROOT }, WORKTREE, CHECKOUTS);
    expect(said).toContain(`Port 5180 is held by this repository's dev server, running in another checkout of it (${ROOT})`);
    expect(said).toContain("not this one's");
  });

  it("tells a worktree inside the project's folder from the project's checkout: a program runs in the innermost checkout that holds its folder", () => {
    expect(portHolderSaid(5180, { pid: 7, command: "vite", cwd: `${WORKTREE}/src` }, ROOT, CHECKOUTS)).toContain(`running in another checkout of it (${WORKTREE})`);
    expect(portHolderSaid(5180, { pid: 7, command: "vite", cwd: WORKTREE }, WORKTREE, CHECKOUTS)).toContain("held by this repository's dev server (pid 7)");
  });

  it("is another program, with its command, when it runs anywhere else: another project's dev server is not this one's to stop", () => {
    const said = portHolderSaid(5180, { pid: 4242, command: "node /Volumes/Projects/medium/node_modules/.bin/vite --port 5180", cwd: "/Volumes/Projects/medium" }, ROOT, CHECKOUTS);
    expect(said).toContain("Port 5180 is held by another program, not this repository's");
    expect(said).toContain("node /Volumes/Projects/medium/node_modules/.bin/vite --port 5180");
  });

  it("is another program, when it runs in a folder whose name only begins like a checkout's, or nobody can say where it runs", () => {
    expect(portHolderSaid(5180, { pid: 1, command: "vite", cwd: `${ROOT}-2025` }, ROOT, CHECKOUTS)).toContain("another program");
    expect(portHolderSaid(5180, { pid: 1, command: "vite" }, ROOT, CHECKOUTS)).toContain("another program");
  });

  it("is nobody: the port is free", () => {
    expect(portHolderSaid(5180, null, ROOT, CHECKOUTS)).toBe("Port 5180 is free.");
  });
});
