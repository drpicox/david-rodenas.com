import { execFileSync } from "node:child_process";
import { constants, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readlinkSync, realpathSync, rmSync, symlinkSync, unlinkSync } from "node:fs";
import { constants as os, tmpdir } from "node:os";
import { dirname, join } from "node:path";

/** How a run is stopped: from a terminal, by whatever started it, by a terminal closed. */
const STOPS = ["SIGINT", "SIGTERM", "SIGHUP"];

/**
 * What `git add -A` would commit: the files git tracks, as they are in the
 * folder, and those it does not that it does not ignore. Asked with none of
 * git's own variables, which a hook hands down, and which would have git
 * read another index.
 */
function filesOf(root) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")));
  const listed = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: root, env, encoding: "utf8", maxBuffer: 1 << 26 });
  return [...new Set(listed.split("\0").filter(Boolean))];
}

/** The node_modules the checkout's tools come from: its own, or, for a worktree inside the project that has none, the first above it, as node itself would find it. */
function nodeModulesOf(root) {
  for (let dir = root; dirname(dir) !== dir; dir = dirname(dir)) if (existsSync(join(dir, "node_modules", ".bin"))) return realpathSync(join(dir, "node_modules"));
  return join(root, "node_modules");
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
 * A copy taken away: the link to node_modules unlinked first, so that
 * removing the rest can never reach into what it links to.
 */
function takenAway(copy) {
  try {
    unlinkSync(join(copy, "node_modules"));
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  rmSync(copy, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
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
