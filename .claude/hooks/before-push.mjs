import { readFileSync, realpathSync } from "node:fs";
import { pushedTipsOf } from "../../src/features/architecture/pushedTipsOf.ts";
import { checkTree } from "./checkTree.mjs";
import { gitIn } from "./gitIn.mjs";
import { whyOf } from "./whyOf.mjs";

/**
 * Git's own hook before a push, as `.githooks/pre-push` runs it for an agent
 * of Claude Code, with the refs being pushed on its input. Nothing is pushed
 * unless the commit each ref is pushed at is known green, or found green now:
 * its tree on its first parent, the history read up to that parent, as the
 * deploy reads it once the commit is pushed — not up to HEAD, which may be
 * another line altogether. What the deploy builds is that commit, so the
 * commits under it are not checked again. A commit made past the check
 * before a commit — by a person, by another tool, with the check skipped, by
 * a rebase, a cherry-pick or a revert, which make commits without it — is
 * checked here, in a copy of itself when the folder has moved on from it.
 */
const tips = pushedTipsOf(readFileSync(0, "utf8"));
const git = gitIn(process.cwd(), process.env);
let root;
try {
  root = realpathSync(git("rev-parse", "--show-toplevel"));
} catch (error) {
  console.error(`Not pushed: the checkout could not be read, which counts as red: ${whyOf(error)}`);
  process.exit(1);
}

/** What the folder had to do with what was found, where it was not where the tree was checked. */
const AGAIN = " The folder changed while it was checked where it stands, so it was checked again in a copy of itself, and what the folder holds had no part in it.";
const APART = { "in a copy": " It was checked in a copy of itself, so what the folder holds beside it had no part in it.", "again in a copy": AGAIN };

let refused = false;
for (const tip of tips) {
  const started = Date.now();
  let made;
  try {
    made = { on: git("rev-parse", "--verify", `${tip}^1`), tree: git("rev-parse", `${tip}^{tree}`) };
  } catch (error) {
    console.error(`Not pushed: what ${tip.slice(0, 7)} holds, or the commit it was made on, could not be read, which counts as red: ${whyOf(error)}`);
    refused = true;
    continue;
  }
  const { place, red } = await checkTree(root, made);
  if (red) {
    console.error(`Not pushed: commit ${tip.slice(0, 7)} is red. Put it right, then push.${APART[place] ?? ""}\n\n${red}`);
    refused = true;
  } else if (place !== "known green") console.error(`Commit ${tip.slice(0, 7)} is green, checked ${place} in ${Math.round((Date.now() - started) / 1_000)} s.${place === "again in a copy" ? AGAIN : ""}`);
}
process.exit(refused ? 1 : 0);
