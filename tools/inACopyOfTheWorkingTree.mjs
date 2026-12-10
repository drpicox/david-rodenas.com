import { execFileSync } from "node:child_process";
import { constants, copyFileSync, lstatSync, mkdirSync, mkdtempSync, readlinkSync, symlinkSync } from "node:fs";
import { constants as os, tmpdir } from "node:os";
import { dirname, join } from "node:path";
// The copy is made as the checks before a commit make theirs, with the same node_modules linked in, and taken away the same way.
import { nodeModulesOf } from "../.claude/hooks/nodeModulesOf.mjs";
import { takenAway } from "../.claude/hooks/takenAway.mjs";
import { withoutGit } from "../.claude/hooks/withoutGit.mjs";

/** How a run is stopped: from a terminal, by whatever started it, by a terminal closed. */
const STOPS = ["SIGINT", "SIGTERM", "SIGHUP"];

/**
 * What `git add -A` would commit: the files git tracks, as they are in the
 * folder, and those it does not that it does not ignore. Asked with none of
 * git's own variables, which a hook hands down, and which would have git
 * read another index.
 */
function filesOf(root) {
  const listed = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: root, env: withoutGit(), encoding: "utf8", maxBuffer: 1 << 26 });
  return [...new Set(listed.split("\0").filter(Boolean))];
}

function copied(root, copy) {
  for (const file of filesOf(root)) {
    let found;
    try {
      found = lstatSync(join(root, file));
    } catch {
      // Taken out of the folder, and not yet out of git: git add -A would take it out of the commit too.
      continue;
    }
    mkdirSync(dirname(join(copy, file)), { recursive: true });
    if (found.isSymbolicLink()) symlinkSync(readlinkSync(join(root, file)), join(copy, file));
    // A clone, where the disk can make one, costs nothing until it is written to.
    else if (found.isFile()) copyFileSync(join(root, file), join(copy, file), constants.COPYFILE_FICLONE);
  }
  symlinkSync(nodeModulesOf(root), join(copy, "node_modules"), "dir");
}

/**
 * Hands `use` a copy of the working tree — what `git add -A` would commit,
 * in a folder of its own outside the checkout, with the checkout's
 * node_modules linked into it — and takes the copy away once `use` is done,
 * or once the process ends, however it ends: by exiting, or stopped by
 * SIGINT, SIGTERM or SIGHUP, which node, left to itself, ends on without
 * running anything that was to run on the way out.
 *
 * What is changed in the copy is never seen in the folder: the dev server
 * there does not serve it, an edit made there meanwhile is not overwritten,
 * and a run stopped halfway leaves nothing behind it.
 *
 * Not a worktree, nor the index checked out: neither holds the work not
 * committed yet, and that is what a tool run before a commit looks at.
 */
export async function inACopyOfTheWorkingTree(root, use) {
  const copy = mkdtempSync(join(tmpdir(), "working-tree-"));
  let gone = false;
  const takeAway = () => {
    if (gone) return;
    gone = true;
    takenAway(copy);
  };
  // Stopped by a signal, the tool ends as one so stopped does, and the copy goes on the way out.
  const stops = STOPS.map((signal) => [signal, () => process.exit(128 + os.signals[signal])]);
  process.once("exit", takeAway);
  for (const [signal, stop] of stops) process.once(signal, stop);
  try {
    copied(root, copy);
    return await use(copy);
  } finally {
    takeAway();
    process.off("exit", takeAway);
    for (const [signal, stop] of stops) process.off(signal, stop);
  }
}
