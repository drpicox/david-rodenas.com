import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { deployRunOf } from "../../src/features/architecture/deployRunOf.ts";
import { deployWatchedSaid } from "../../src/features/architecture/deployWatchedSaid.ts";
import { pushedToMainOf } from "../../src/features/architecture/pushedToMainOf.ts";
import { watchDeploy } from "../../src/features/architecture/watchDeploy.ts";
import { gitIn } from "./gitIn.mjs";
import { rootOf } from "./rootOf.mjs";
import { whyOf } from "./whyOf.mjs";

/** Where the site is served, which says when it last changed. */
const SITE = "https://david-rodenas.com/";
/** The workflow that publishes it, and the job of it that does, whose check GitHub names after it. */
const WORKFLOW = ".github/workflows/deploy.yml";
const JOB = "deploy";
/** How long a question to GitHub, or to the site, may take. */
const SECONDS = 30;

/**
 * A Claude Code hook, after a git command, run in the background: when the
 * command pushed to main, it watches the deploy of what it pushed, and wakes
 * the agent, by ending with code 2, when the deploy failed, was cancelled
 * with nothing after it to publish what was pushed, has not landed fifteen
 * minutes after the push, or could not be watched — the site is then not
 * serving what the agent pushed, and nobody else may hear of it. When it
 * landed, the agent is told so on its next turn. What it decides is decided
 * in src/features/architecture and tested there (`pushedToMainOf`,
 * `watchDeploy`, `deployWatchedSaid`): here, only what it asks, and of whom.
 * Anything else git does ends it at once, and quietly.
 */

/** Every string in what the tool answered, whatever its shape: git says what it pushed on its error output, which may come back apart from the rest. */
const stringsOf = (value) => (typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(stringsOf) : []);

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const root = rootOf(input);
const pushed = root && existsSync(join(root, WORKFLOW)) ? pushedToMainOf(String(input.tool_input?.command ?? ""), stringsOf(input.tool_response).join("\n")) : null;
if (!pushed) process.exit(0);

const git = gitIn(root, undefined, SECONDS);
let commit = pushed;
try {
  commit = git("rev-parse", "--verify", `${pushed}^{commit}`);
} catch {
  // GitHub knows a commit by the start of its name too.
}
/** gh, in the checkout, so that `{owner}/{repo}` are its own; what it fails with is said in its words. */
const gh = (...args) => {
  try {
    return execFileSync("gh", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: SECONDS * 1_000 });
  } catch (error) {
    throw new Error(whyOf(error.stderr || error).split("\n")[0]);
  }
};

let told;
try {
  const watched = await watchDeploy(commit, {
    modified: async () => {
      try {
        return (await fetch(SITE, { method: "HEAD", signal: AbortSignal.timeout(SECONDS * 1_000) })).headers.get("last-modified");
      } catch {
        return null;
      }
    },
    deployOf: async (sha) => deployRunOf(JSON.parse(gh("api", `repos/{owner}/{repo}/commits/${sha}/check-runs?check_name=${JOB}`)), JOB),
    mainOf: async () => git("ls-remote", "origin", "refs/heads/main").split(/\s/)[0] ?? "",
    now: () => Date.now(),
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  });
  told = deployWatchedSaid(commit, watched);
} catch (error) {
  // A watch that broke is not a deploy that landed: said, as GitHub could not be asked.
  told = deployWatchedSaid(commit, { how: "unasked", why: whyOf(error).split("\n")[0] });
}
// Ended by itself rather than by process.exit, which can cut short what is still on its way down a pipe.
if (told.wake) {
  process.stderr.write(`${told.said}\n`);
  process.exitCode = 2;
} else process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: told.said } }));
