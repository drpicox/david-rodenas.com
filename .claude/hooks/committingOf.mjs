import { execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { amendsOf } from "../../src/features/architecture/amendsOf.ts";
import { gitIn } from "./gitIn.mjs";

/** A process's command line, as ps shows it; none, when it cannot be read. */
function commandLineOf(pid) {
  try {
    return execFileSync("ps", ["-o", "args=", "-p", String(pid)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

/**
 * The commit git is making, read where git's hook before a commit or a merge
 * runs — at the top of the checkout, with git as its parent: the checkout; the
 * tree, written from the index git hands the hook, so that `commit -a` and
 * `commit <paths>` are what is read; and the commit it is made on, HEAD, or,
 * for an amend, which replaces HEAD, the commit before it. Git does not tell
 * the hook of an amend, so its command line is read (`amendsOf`).
 */
export function committingOf() {
  // Git may name the index from the top of the checkout, where it runs the hook: named whole, it is the same wherever git is asked.
  const index = process.env.GIT_INDEX_FILE;
  const git = gitIn(process.cwd(), index ? { ...process.env, GIT_INDEX_FILE: resolve(index) } : process.env);
  return {
    root: realpathSync(git("rev-parse", "--show-toplevel")),
    on: git("rev-parse", "--verify", amendsOf(commandLineOf(process.ppid)) ? "HEAD^1" : "HEAD"),
    tree: git("write-tree"),
  };
}
