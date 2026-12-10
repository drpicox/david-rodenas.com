import { execFileSync } from "node:child_process";

/**
 * The environment without git's own variables. Git hands a hook the index it
 * is committing, and in a worktree the repository, and every git started
 * under them would act on those: a test's own scratch repository would be
 * written into the commit being made.
 */
export function withoutGit(env = process.env) {
  return Object.fromEntries(Object.entries(env).filter(([name]) => !name.startsWith("GIT_")));
}

/** Why something could not be done, in the words of what refused: git says it after the command it failed, and a stack's frames never do. */
export const whyOf = (error) =>
  (error instanceof Error ? error.message : String(error))
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("at "))
    .slice(0, 4)
    .join("\n");

/** git, in a folder, with none of git's own variables unless given them, and stopped after so many seconds if given those: what it answers, trimmed. */
export const gitIn =
  (dir, env = withoutGit(), seconds = undefined) =>
  (...args) =>
    execFileSync("git", args, { cwd: dir, env, encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "pipe"], timeout: seconds && seconds * 1_000 }).trim();
