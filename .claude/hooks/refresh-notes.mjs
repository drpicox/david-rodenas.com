import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";

/**
 * The history and the notes written again in the background, for the hook
 * after an edit, which starts this, detached, when the notes are older than
 * HEAD. When the history tool fails, what it said is left beside them, so
 * that the hook says so, rather than say edit after edit that they are on
 * their way; when it does well, that is taken away.
 *
 *   node .claude/hooks/refresh-notes.mjs <history> <notes> <failed>
 */
const [history, notes, failed] = process.argv.slice(2);
/** Twice what the check allows it: nobody waits on this one. */
const LIMIT = 120_000;

const run = spawnSync(process.execPath, ["tools/architecture-history.mjs", "--out", history, "--notes", notes, "--with-working-tree"], { encoding: "utf8", timeout: LIMIT, maxBuffer: 1 << 26 });
if (run.status === 0) rmSync(failed, { force: true });
else {
  // The first lines that say what went wrong — a stack's frames never do — without the time and the tags Vite starts its own with: a module that would not load, and where.
  const said = `${run.stderr ?? ""}\n${run.stdout ?? ""}`
    .split("\n")
    .map((line) => line.trim().replace(/^\d{1,2}:\d{2}:\d{2}( [ap]m)? (\[\w+\] )?(\(\w+\) )?/i, ""))
    .filter((line) => /error|could not/i.test(line) && !line.startsWith("at "))
    .slice(0, 2)
    .join(" ");
  const why = said || (run.signal ? `it did not finish in ${LIMIT / 1_000} s` : (run.error?.message ?? `it ended with ${run.status}`));
  writeFileSync(failed, `${why.slice(0, 300)}\n`);
}
