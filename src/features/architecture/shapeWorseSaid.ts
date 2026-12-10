import type { History } from "./History";
import { type Shape, shapeOf } from "./shapeOf";
import { type ShapeFiles, shapeFilesOf } from "./shapeFilesOf";
import type { Snapshot } from "./Snapshot";

/** The history, as far as is asked of it here: each commit, and the source at it. */
interface Before {
  readonly history: Pick<History, "commits">;
  readonly snapshots: readonly Snapshot[];
}

/** As many names as a line can still be read with. */
const NAMED = 40;
const listed = (names: readonly string[]) => (names.length > NAMED ? `${names.slice(0, NAMED).join(", ")}, and ${names.length - NAMED} more` : names.join(", "));

/**
 * The files no test imports that the history did not count so at the last
 * commit it read before this source: the one before the commit being checked,
 * whether the history stops there or goes on to this source as one more, as
 * the check before a commit writes it. On a desk, the history is whatever was
 * written last, so the commit is named. With no history, or one that never
 * knew another source, every one of them.
 */
function newlyUntested(now: readonly string[], before: Before | undefined): string {
  const key = now.join("\n");
  for (const [at, snapshot] of [...(before?.snapshots ?? []).entries()].reverse()) {
    const then = shapeFilesOf(snapshot).untested;
    if (then.join("\n") === key) continue;
    const counted = new Set(then);
    return `new since ${before?.history.commits[at]?.sha ?? "the history"}: ${listed(now.filter((path) => !counted.has(path)))}`;
  }
  return `all of them: ${listed(now)}`;
}

/** Where each measure stands, said: what a ratchet that got worse names, so that nobody has to go looking for it. */
const whereOf: Record<keyof Shape, (files: ShapeFiles, before: () => Before | undefined) => string> = {
  againstStability: (files) => listed(files.againstStability),
  deepestCore: (files) => `the deepest core, ${files.deepestCore.length} files: ${listed(files.deepestCore)}`,
  tallestStack: (files) => `the tallest chain: ${files.tallestStack.join(" → ")}`,
  untested: (files, before) => newlyUntested(files.untested, before()),
};

/**
 * What the ratchet says of each measure of the source that got worse than it
 * holds: how much, and where — the box arrows against stability, the files of
 * the deepest core, the tallest chain from its top, the files no test imports
 * that were not so before — so that whoever made it worse is told where, by
 * name, and has no script to write to find the knot. The history is read
 * only to tell which files no test imports are new, since reading it costs.
 */
export function shapeWorseSaid(held: Readonly<Record<string, number>>, snapshot: Snapshot, history: () => Before | undefined = () => undefined): string[] {
  const now = shapeOf(snapshot);
  const worse = (Object.keys(now) as (keyof Shape)[]).filter((name) => now[name] > (held[name] ?? 0));
  if (worse.length === 0) return [];
  const files = shapeFilesOf(snapshot);
  return worse.map((name) => `${name}: ${held[name] ?? 0} held, ${now[name]} now — ${whereOf[name](files, history)}`);
}
