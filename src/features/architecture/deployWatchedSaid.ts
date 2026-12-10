import type { DeployWatched } from "./watchDeploy";

/** Where the runs of the deploy are listed, to see one that cannot be pointed at. */
const LISTED = "`gh run list --workflow deploy.yml`";

/** The run a check of it points at, for `gh run view`: its page is `…/actions/runs/<run>/job/<job>`. */
const runOf = (url: string) => /\/actions\/runs\/(\d+)/.exec(url)?.[1];

/**
 * What the agent is told, after a push, of the deploy of what it sent to
 * main, and whether it is woken for it: not when the deploy landed, or gave
 * way to a later push's that publishes what it pushed too — it hears so on
 * its next turn — and when the deploy failed, was cancelled with nothing
 * after it, has not landed in time, or could not be watched at all, since
 * then the site is not serving what it pushed, and it may not know.
 */
export function deployWatchedSaid(commit: string, watched: DeployWatched): { readonly wake: boolean; readonly said: string } {
  const deploy = `The deploy of ${commit.slice(0, 7)}`;
  const before = "the site still serves what was published before it";
  switch (watched.how) {
    case "landed":
      return { wake: false, said: `${deploy} has landed: what it built is published.` };
    case "replaced":
      return { wake: false, said: `${deploy} gave way to the deploy of a later push, ${watched.by.slice(0, 7)}, which publishes it too.` };
    case "failed": {
      const how = watched.run.conclusion && watched.run.conclusion !== "failure" ? ` (${watched.run.conclusion.replaceAll("_", " ")})` : "";
      const run = runOf(watched.run.url);
      const where = run ? `: ${watched.run.url}. \`gh run view ${run} --log-failed\` says why` : `. ${LISTED} says where to read why`;
      return { wake: true, said: `${deploy} failed${how}, so ${before}${where}; put it right, then push.` };
    }
    case "cancelled":
      return { wake: true, said: `${deploy} was cancelled, and no later push publishes it, so ${before}: \`gh workflow run deploy.yml\` runs it again.` };
    case "late": {
      const stands = watched.run ? `it is ${watched.run.status === "in_progress" ? "still running" : "still waiting its turn"}, ${watched.run.url}` : "GitHub shows no deploy of it";
      return { wake: true, said: `${deploy} has not landed ${watched.minutes} minutes after the push: ${stands}. ${LISTED} says where it stands.` };
    }
    case "unasked":
      return { wake: true, said: `${deploy} could not be watched, since GitHub could not be asked (${watched.why}): ${LISTED} says how it went.` };
  }
}
