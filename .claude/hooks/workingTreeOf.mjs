import { copyFileSync, existsSync, rmSync } from "node:fs";
import { gitIn } from "./gitIn.mjs";
import { withoutGit } from "./withoutGit.mjs";

/**
 * The tree of the working tree: what `git add -A` would commit, everything
 * not ignored in it, hashed by git through an index of its own — a copy of
 * the checkout's, so only what changed is read again — and the real index
 * left as it was, though a commit under way holds it. Git reads the files and
 * leaves a folder that is another checkout alone, where reading every
 * untracked path as a file once crashed the check. What git cannot add — a
 * repository inside with no commit yet — it says why, and so does this.
 */
export function workingTreeOf(root) {
  const git = gitIn(root);
  const [real, index] = git("rev-parse", "--path-format=absolute", "--git-path", "index", "--git-path", `claude-index.${process.pid}-${Date.now()}`).split("\n");
  try {
    if (existsSync(real)) copyFileSync(real, index);
    const env = { ...withoutGit(), GIT_INDEX_FILE: index };
    gitIn(root, env)("add", "-A");
    return gitIn(root, env)("write-tree");
  } finally {
    rmSync(index, { force: true });
  }
}
