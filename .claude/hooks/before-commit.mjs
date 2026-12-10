import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { gitIn, whyOf } from "./git.mjs";
import { checkTree } from "./green.mjs";

/**
 * Git's own hook before a commit, as `.githooks/pre-commit` runs it for an
 * agent of Claude Code. The commit is not made while the tree it would make
 * is red: what is committed is what the deploy builds, and a red commit is a
 * failed deploy that the next commit has to mend. The tree is the one git is
 * committing, written from the index git hands the hook — so `commit -a` and
 * `commit <paths>` are what is checked — and not the folder's: a hook of
 * Claude Code before the command, which this replaces, saw the folder before
 * the command's own `git add`, and never saw `git -C`, `sh -c`, or any other
 * way to commit. A tree that is not the folder's is checked in a copy of
 * itself. Whatever goes wrong refuses the commit, saying why: a check that
 * fails must never be one that lets a commit through.
 */
// Git may name the index from the top of the checkout, where it runs the hook: named whole, it is the same wherever git is asked.
const index = process.env.GIT_INDEX_FILE;
const git = gitIn(process.cwd(), index ? { ...process.env, GIT_INDEX_FILE: resolve(index) } : process.env);
let tree;
let root;
try {
  tree = git("write-tree");
  root = realpathSync(git("rev-parse", "--show-toplevel"));
} catch (error) {
  console.error(`Not committed: the tree being committed could not be read, which counts as red: ${whyOf(error)}`);
  process.exit(1);
}

const started = Date.now();
const { place, red } = await checkTree(root, tree);
const short = tree.slice(0, 7);
if (red) {
  const apart = place === "in a copy" ? " It was checked in a copy of itself, so what is not staged had no part in it." : "";
  console.error(`Not committed: the tree being committed (${short}) is red. Put it right, then commit.${apart}\n\n${red}`);
  process.exit(1);
}
if (place !== "known green") console.error(`The tree being committed (${short}) is green, checked ${place} in ${Math.round((Date.now() - started) / 1_000)} s.`);
