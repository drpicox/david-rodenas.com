import { readFileSync, rmSync } from "node:fs";
import { stopHeldOf } from "../../src/features/architecture/stopHeldOf.ts";
import { turnEndedRedSaid } from "../../src/features/architecture/turnEndedRedSaid.ts";
import { checkTree } from "./checkTree.mjs";
import { gitIn } from "./gitIn.mjs";
import { jsonOf } from "./jsonOf.mjs";
import { placesOf } from "./placesOf.mjs";
import { rememberedOf } from "./rememberedOf.mjs";
import { rootOf } from "./rootOf.mjs";
import { whyOf } from "./whyOf.mjs";
import { workingTreeOf } from "./workingTreeOf.mjs";
import { writeWhole } from "./writeWhole.mjs";

/**
 * A Claude Code hook, when the agent is about to end its turn. If anything is
 * not committed, the type check and the tests have to be green, or the agent
 * is told to put them right first, with what is red. The checkout is the one
 * the agent works in, so a worktree checks itself, and what is not committed
 * is known by its tree, as one more commit on HEAD, as a commit's is, so a
 * working tree found green on HEAD before costs nothing. Whether the turn is held is `stopHeldOf`: the same
 * red twice at most, since a red the agent cannot mend is for the person to
 * see, and the turn of one prompt three times at most, so that holding it can
 * never loop. Claude Code says when the agent goes on because it was held;
 * that is no reason to let it go, and only the counting decides. When no red
 * could be held any more, no check is made, since its answer would change
 * nothing, and the person is told the turn ended red, with what was red, or
 * unchecked (`turnEndedRedSaid`): letting a red through is for them to see it.
 */
const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const root = rootOf(input);
if (!root) process.exit(0);
const git = gitIn(root);
const held = git("rev-parse", "--path-format=absolute", "--git-path", "claude-held");
const prompt = input.prompt_id || input.session_id || "";

let tree;
let red = null;
try {
  tree = workingTreeOf(root);
} catch (error) {
  // The same failure, held as the same red.
  tree = "unreadable";
  red = `The working tree could not be read, which counts as red: ${whyOf(error)}`;
}
let head = null;
try {
  head = { commit: git("rev-parse", "HEAD"), tree: git("rev-parse", "HEAD^{tree}") };
} catch {}

const before = jsonOf(held);
if (!red && tree === head?.tree) {
  // Nothing is left uncommitted: nothing to hold, and nothing held is kept.
  rmSync(held, { force: true });
  process.exit(0);
}
const holdable = stopHeldOf(before, { prompt, tree, red: true });
if (!holdable.hold) {
  const last = rememberedOf(placesOf(root)).red;
  const known = red ?? (last?.on === (head?.commit ?? "") && last.tree === tree ? last.red : undefined);
  process.stdout.write(JSON.stringify({ systemMessage: turnEndedRedSaid(holdable.because, known) }));
  process.exit(0);
}
red ??= (await checkTree(root, { on: head?.commit ?? "", tree })).red;

const { hold, held: after } = stopHeldOf(before, { prompt, tree, red: red !== null });
if (after) writeWhole(held, `${JSON.stringify(after)}\n`);
else rmSync(held, { force: true });
if (hold) process.stdout.write(JSON.stringify({ decision: "block", reason: `Not yet: what is not committed leaves the source red. Put it right before stopping.\n\n${red}` }));
