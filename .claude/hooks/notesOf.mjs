import { spawn } from "node:child_process";
import { statSync, writeFileSync } from "node:fs";
import { notesPlanOf } from "../../src/features/architecture/notesPlanOf.ts";
import { gitIn } from "./gitIn.mjs";
import { textOf } from "./textOf.mjs";

const mtimeOf = (file) => statSync(file, { throwIfNoEntry: false })?.mtimeMs;

/**
 * The notes the check writes beside the history, as a hook finds them:
 * whether they can be read (`notesPlanOf`), where they and what each agent
 * was told of them are, and what the last try to write them again said, if
 * it failed. Notes older than HEAD are written again in the background, by
 * refresh-notes.mjs, started here, detached, once: the hook after an edit and
 * the one when a session starts both ask, and neither waits.
 */
export function notesOf(root) {
  const git = gitIn(root);
  const named = ["claude-notes.json", "claude-history.json", "claude-notes.refresh", "claude-notes.failed", "claude-said.json", "logs/HEAD"];
  const [notes, history, started, failed, said, moved] = git("rev-parse", "--path-format=absolute", ...named.flatMap((name) => ["--git-path", name])).split("\n");
  const now = Date.now();
  // When HEAD last moved is when its log was last written; a repository that keeps none has the time of its last commit.
  const headMovedAt = mtimeOf(moved) ?? Number(git("log", "-1", "--format=%ct")) * 1_000;
  const plan = notesPlanOf({ writtenAt: mtimeOf(notes), headMovedAt, refreshStartedAt: mtimeOf(started), refreshFailedAt: mtimeOf(failed), now });
  // What the last try said, read before another starts over it.
  const failure = plan.failed ? textOf(failed).trim().split("\n")[0] : "";
  if (plan.refresh) {
    writeFileSync(started, `${now}\n`);
    spawn(process.execPath, [".claude/hooks/refresh-notes.mjs", history, notes, failed], { cwd: root, detached: true, stdio: "ignore" })
      .on("error", () => {})
      .unref();
  }
  return { plan, notes, said, failure };
}
