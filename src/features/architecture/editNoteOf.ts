import type { Change } from "./History";
import { plural } from "./plural";
import { reachedByOf } from "./reachedByOf";
import type { HistoryRead } from "./readHistory";
import type { Snapshot } from "./Snapshot";
import { SWEEP } from "./SWEEP";
import { sweepsOf } from "./sweepsOf";
import { type Thread, threadsOf } from "./threadsOf";

const nameOf = (path: string) => path.split("/").pop() ?? path;
/** Files a note names it changes with: the ones it changed with most. */
const PARTNERS = 4;
/** What the history tool calls the work not committed yet, when it reads it in as one more commit. */
const WORKING = "working";

/** Whether a commit did anything to the source: the work not committed yet may touch none of it. */
function didAnything(change: Change | undefined): boolean {
  return change !== undefined && [change.added, change.removed, change.moved, change.resized, change.retyped, change.changed, change.linked, change.unlinked].some((each) => each.length > 0);
}

/** How far the history goes: its last commit, or, where the last is the work not committed yet and it did something, the commit before and that. */
function upToOf(read: HistoryRead, at: number): string {
  const [last, before] = [read.history.commits[at], read.history.commits[at - 1]];
  if (last?.sha !== WORKING) return last?.sha ?? "";
  if (!didAnything(read.history.changes[at])) return before?.sha ?? "";
  return before ? `${before.sha} and what is not committed yet` : "what is not committed yet";
}

/** The tests of a snapshot, in its order, each with the files it imports. */
function testsOf(snapshot: Snapshot): { readonly path: string; readonly imports: ReadonlySet<number> }[] {
  const tests = new Map(snapshot.modules.filter((module) => module.test).map((test) => [test.id, { path: test.path, imports: new Set<number>() }]));
  for (const { from, to } of snapshot.dependencies) tests.get(from)?.imports.add(to);
  return [...tests.values()];
}

/** How many files that ship need each one directly. */
function neededByOf(snapshot: Snapshot): Map<number, number> {
  const shipped = new Set(snapshot.modules.filter((module) => !module.test).map((module) => module.id));
  const neededBy = new Map<number, number>();
  for (const { from, to } of snapshot.dependencies) if (shipped.has(from) && shipped.has(to) && from !== to) neededBy.set(to, (neededBy.get(to) ?? 0) + 1);
  return neededBy;
}

/** Each file's threads: what it changed together with. */
function threadsByFile(threads: readonly Thread[]): Map<number, Thread[]> {
  const byFile = new Map<number, Thread[]>();
  for (const thread of threads)
    for (const id of [thread.a, thread.b]) {
      const mine = byFile.get(id);
      if (mine) mine.push(thread);
      else byFile.set(id, [thread]);
    }
  return byFile;
}

/**
 * How often a file changed since it was written, the sweeps it was in left
 * out, as the picture's heat and sizes leave them out, and how many those
 * were: a rename across the source, or a rule applied everywhere, says
 * nothing of any one file it touched.
 */
function changedSaid(changed: readonly number[], sweeps: ReadonlySet<number>): string {
  const swept = changed.filter((commit) => sweeps.has(commit)).length;
  return `changed ${plural(changed.length - swept, "time")} since it was written${swept > 0 ? `, not counting ${plural(swept, "sweep")} of more than ${SWEEP} files at once` : ""}`;
}

/**
 * What an agent is told of a file it has just edited, from the history as far
 * as it goes: how often the file has changed, the sweeps left out, which say
 * nothing of it, and how many there were; what it usually changes with,
 * and, of each one no arrow joins it to, whether a test imports both and so
 * holds what the two agree on; what needs it and how far a change to it could
 * reach; and the tests that import it. It is the panel beside the picture,
 * said at the moment it matters. Nothing, of a file the history does not know
 * yet.
 *
 * Asked of a history once, it answers for any file of its last commit: what
 * is worked out of the whole history — what changed together, what reaches
 * what — is worked out once, so a note for every file costs little more than
 * a note for one.
 */
export function editNoteOf(read: HistoryRead): (path: string) => string | null {
  const at = read.snapshots.length - 1;
  const snapshot = read.snapshots[at];
  // A snapshot stands for each commit: with none, the history has nothing to say.
  if (!snapshot) return () => null;
  const upTo = upToOf(read, at);
  const byPath = new Map(snapshot.modules.map((module) => [module.path, module.id]));
  const pathOf = new Map(snapshot.modules.map((module) => [module.id, module.path]));
  const sweeps = sweepsOf(read.history);
  const changed = new Map(read.lives.map((life) => [life.id, life.changed]));
  const tests = testsOf(snapshot);
  const neededBy = neededByOf(snapshot);
  const reaches = reachedByOf(snapshot);
  const threads = threadsByFile(threadsOf(read.history, snapshot));

  return (path) => {
    const id = byPath.get(path);
    if (id === undefined) return null;
    const holding = (other: number) => tests.find(({ imports }) => imports.has(id) && imports.has(other))?.path;
    const partners = (threads.get(id) ?? [])
      .map(({ a, b, together, joined }) => ({ other: a === id ? b : a, together, joined }))
      .sort((x, y) => y.together - x.together || x.other - y.other)
      .slice(0, PARTNERS)
      .map(({ other, together, joined }) => {
        const name = nameOf(pathOf.get(other) ?? "");
        if (joined !== "none") return `${name} ${together}×`;
        const test = holding(other);
        return `${name} ${together}× (no arrow joins them, ${test ? `held by ${nameOf(test)}` : "and no test imports both"})`;
      });
    const importing = tests.filter(({ imports }) => imports.has(id)).map((test) => nameOf(test.path));
    return [
      `${path} ${changedSaid(changed.get(id) ?? [], sweeps)}, in the history to ${upTo}.`,
      partners.length > 0 ? `It usually changes with ${partners.join(", ")}.` : "No file has changed with it twice.",
      `It is needed by ${plural(neededBy.get(id) ?? 0, "file")} directly; a change to it could reach ${reaches.get(id) ?? 0}.`,
      importing.length > 0 ? `The tests that import it: ${importing.join(", ")}.` : "No test imports it.",
    ].join(" ");
  };
}
