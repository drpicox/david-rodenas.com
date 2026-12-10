import { realpathSync } from "node:fs";
import { dirname } from "node:path";
import { hookRootOf } from "../../src/features/architecture/hookRootOf.ts";
import { gitIn } from "./gitIn.mjs";

/** Where a folder stands in git, as it really is, through any link: the top of its checkout and the repository its checkouts share; or nothing, for a folder in no repository, or not there. */
function checkoutOf(dir) {
  try {
    const [top, repository] = gitIn(dir)("rev-parse", "--path-format=absolute", "--show-toplevel", "--git-common-dir").split("\n");
    return { top: realpathSync(top), repository: realpathSync(repository) };
  } catch {
    return null;
  }
}

/**
 * The checkout a hook of Claude Code checks, from what the hook is handed:
 * the one the agent works in, as the cwd says, so that a worktree checks
 * itself — Claude Code keeps the project's folder where the session began —
 * or else the project's; none, when neither is in a repository. After an
 * edit, the one that holds the file, when it is one of the project's, since
 * an agent may edit a worktree's file from another checkout by its path
 * (`hookRootOf`).
 */
export function rootOf(input) {
  const file = input?.tool_input?.file_path;
  return hookRootOf({ editing: typeof file === "string" && file ? dirname(file) : undefined, cwd: input?.cwd || undefined, projectDir: process.env.CLAUDE_PROJECT_DIR || undefined }, checkoutOf);
}
