import { committingOf } from "./committingOf.mjs";
import { checkTree } from "./checkTree.mjs";
import { whyOf } from "./whyOf.mjs";

/**
 * Git's own hook before a commit, and before a merge makes its commit, as
 * `.githooks/pre-commit` and `.githooks/pre-merge-commit` run it for an agent
 * of Claude Code. The commit is not made while the tree it would make
 * is red on the commit it is made on: what is committed is what the deploy
 * builds, and a red commit is a failed deploy that the next commit has to
 * mend. What is checked is what git is committing (`committingOf`) — the
 * tree written from the index git hands the hook, so `commit -a` and
 * `commit <paths>` are what is checked, on HEAD, or, for an amend, on the
 * commit before it — and not the folder: a hook of Claude Code before the
 * command, which this replaces, saw the folder before the command's own
 * `git add`, and never saw `git -C` or `sh -c`. A tree that is not the
 * folder's is checked in a copy of itself. Whatever goes wrong refuses the
 * commit, saying why: a check that fails must never be one that lets a commit
 * through.
 */
let committing;
try {
  committing = committingOf();
} catch (error) {
  console.error(`Not committed: the tree being committed, or the commit it is made on, could not be read, which counts as red: ${whyOf(error)}`);
  process.exit(1);
}

/** What the folder had to do with what was found, where it was not where the tree was checked. */
const AGAIN = " The folder changed while it was checked where it stands, so it was checked again in a copy of itself, and what the folder holds had no part in it.";
const APART = { "in a copy": " It was checked in a copy of itself, so what is not staged had no part in it.", "again in a copy": AGAIN };

const started = Date.now();
const { root, on, tree } = committing;
const { place, red } = await checkTree(root, { on, tree });
const short = tree.slice(0, 7);
if (red) {
  console.error(`Not committed: the tree being committed (${short}) is red. Put it right, then commit.${APART[place] ?? ""}\n\n${red}`);
  process.exit(1);
}
if (place !== "known green") console.error(`The tree being committed (${short}) is green, checked ${place} in ${Math.round((Date.now() - started) / 1_000)} s.${place === "again in a copy" ? AGAIN : ""}`);
