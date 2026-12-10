import type { DeployRun } from "./deployRunOf";

/** What can be asked while the deploy of a commit is watched, and the clock it is watched on. */
export interface Watching {
  /** When the site last changed, as it says; nothing when it cannot be read. */
  readonly modified: () => Promise<string | null>;
  /** The deploy of a commit, as GitHub has it; nothing while it has none. It fails when GitHub cannot be asked. */
  readonly deployOf: (commit: string) => Promise<DeployRun | null>;
  /** The commit main is at on GitHub. It fails when that cannot be read. */
  readonly mainOf: () => Promise<string>;
  readonly now: () => number;
  readonly wait: (ms: number) => Promise<void>;
}

/** How the deploy of what was pushed ended, as far as the watch could tell. */
export type DeployWatched =
  | { readonly how: "landed"; readonly run: DeployRun }
  | { readonly how: "replaced"; readonly by: string }
  | { readonly how: "failed"; readonly run: DeployRun }
  | { readonly how: "cancelled"; readonly run: DeployRun }
  | { readonly how: "late"; readonly minutes: number; readonly run: DeployRun | null }
  | { readonly how: "unasked"; readonly why: string };

/** How often the site is asked when it last changed, which costs nothing. */
const LOOK = 20_000;
/** How long GitHub, whose answers are counted, is left unasked while the site does not change. */
const ASK = 4 * 60_000;
/** How long after the push a deploy that has not landed is said to be late: one takes a few minutes, and may wait for another's. */
const LATE = 15 * 60_000;

/**
 * Whether the site says it changed later than it ever said before: an edge of
 * the cache in front of it may still say an earlier time, for minutes. With
 * nothing said before, there is nothing to have changed from.
 */
function later(seen: string | null, before: string | null): boolean {
  if (seen === null || before === null) return false;
  const [now, then] = [Date.parse(seen), Date.parse(before)];
  return Number.isNaN(now) || Number.isNaN(then) ? seen !== before : now > then;
}

/** How a deploy that has ended ended: a deploy cancelled while it waited its turn gave way to a later push's, which publishes this commit too, if main has moved on. */
async function endOf(run: DeployRun, commit: string, mainOf: Watching["mainOf"]): Promise<DeployWatched> {
  if (run.conclusion === "success") return { how: "landed", run };
  if (run.conclusion !== "cancelled") return { how: "failed", run };
  try {
    const main = await mainOf();
    if (main && main !== commit) return { how: "replaced", by: main };
  } catch {
    // Not known to have moved on: nothing is known to publish it.
  }
  return { how: "cancelled", run };
}

/**
 * Watches, after a push, the deploy of the commit it sent to main, until it
 * ends or is late. The site is asked every twenty seconds when it last
 * changed; GitHub only when that moves — a deploy has landed, this one or
 * another's — and else every four minutes, since a deploy that fails, or
 * publishes nothing new, does not move it; and once more at the end. What
 * GitHub said last stands when it cannot be asked again.
 */
export async function watchDeploy(commit: string, watching: Watching): Promise<DeployWatched> {
  const start = watching.now();
  let modified = await watching.modified();
  let asked = start;
  let run: DeployRun | null = null;
  let answered = false;
  let why = "";
  for (;;) {
    await watching.wait(LOOK);
    const now = watching.now();
    const seen = await watching.modified();
    const moved = later(seen, modified);
    if (moved || modified === null) modified = seen;
    const late = now - start >= LATE;
    if (!moved && !late && now - asked < ASK) continue;
    asked = now;
    try {
      run = await watching.deployOf(commit);
      answered = true;
    } catch (error) {
      why = error instanceof Error ? error.message : String(error);
    }
    if (run?.status === "completed") return endOf(run, commit, watching.mainOf);
    if (late) return answered ? { how: "late", minutes: Math.round((now - start) / 60_000), run } : { how: "unasked", why };
  }
}
