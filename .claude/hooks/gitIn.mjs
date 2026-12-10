import { execFileSync } from "node:child_process";
import { withoutGit } from "./withoutGit.mjs";

/** git, in a folder, with none of git's own variables unless given them, and stopped after so many seconds if given those: what it answers, trimmed. */
export const gitIn =
  (dir, env = withoutGit(), seconds = undefined) =>
  (...args) =>
    execFileSync("git", args, { cwd: dir, env, encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "pipe"], timeout: seconds && seconds * 1_000 }).trim();
