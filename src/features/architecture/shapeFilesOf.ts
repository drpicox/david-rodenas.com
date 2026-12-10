import { againstStabilityOf } from "./againstStabilityOf";
import { boxLinksOf } from "./boxLinksOf";
import { boxOf } from "./boxOf";
import { COMPOSITION } from "./COMPOSITION";
import { measuresOf } from "./measuresOf";
import { reachedByTests } from "./reachedByTests";
import type { Snapshot } from "./Snapshot";
import { stabilityOf } from "./stabilityOf";

/** What each measure the ratchet holds is made of, by name. */
export interface ShapeFiles {
  /** The box arrows against the rule of stable dependencies, each `from → to`, the composition's left out. */
  readonly againstStability: readonly string[];
  /** The files of the deepest core, by name. */
  readonly deepestCore: readonly string[];
  /** The longest chain of what needs what, from the file at its top down to one that needs nothing. */
  readonly tallestStack: readonly string[];
  /** The files that ship, with something in them to run, that no test imports, by name. */
  readonly untested: readonly string[];
}

/** Of the files given, the first by name: the one a chain goes on through, where several would do as well. */
const firstOf = (ids: readonly number[], pathOf: ReadonlyMap<number, string>) => [...ids].sort((a, b) => (pathOf.get(a) ?? "").localeCompare(pathOf.get(b) ?? ""))[0];

/** The tallest chain, read down from the tallest file: each step to a file it needs that stands one lower, which the tallest has, all the way to the ground. */
function tallestChainOf(snapshot: Snapshot, pathOf: ReadonlyMap<number, string>): number[] {
  const heights = measuresOf.heights(snapshot);
  const needs = new Map<number, number[]>();
  // A step is only ever to a file one lower, which neither a test, having no height, nor the file itself can be.
  for (const { from, to } of snapshot.dependencies) needs.set(from, [...(needs.get(from) ?? []), to]);
  const tallest = Math.max(0, ...heights.values());
  const chain: number[] = [];
  for (let at = firstOf([...heights].filter(([, height]) => height === tallest).map(([id]) => id), pathOf); at !== undefined; ) {
    chain.push(at);
    const below = (heights.get(at) ?? 0) - 1;
    at = below < 0 ? undefined : firstOf((needs.get(at) ?? []).filter((id) => heights.get(id) === below), pathOf);
  }
  return chain;
}

/**
 * What each measure the ratchet holds is made of, by name, so that one that
 * gets worse can say where it did, and nobody has to go looking for the knot:
 * the box arrows against Robert C. Martin's rule of stable dependencies, the
 * composition's left out, since it has to point at every feature; the files
 * of the deepest core; the tallest chain of what needs what, from its top
 * down; and the files with something to run that no test imports. The
 * ratchet's counts are these: the arrows, the files no test imports, and the
 * steps of the chain.
 */
export function shapeFilesOf(snapshot: Snapshot): ShapeFiles {
  const pathOf = new Map(snapshot.modules.map((module) => [module.id, module.path]));
  const named = (ids: Iterable<number>) => [...ids].map((id) => pathOf.get(id) ?? "").sort();
  const composition = new Set(COMPOSITION.map(boxOf));
  const tested = reachedByTests(snapshot);
  const cores = measuresOf.cores(snapshot);
  const deepest = Math.max(0, ...cores.values());
  return {
    againstStability: againstStabilityOf(boxLinksOf(snapshot), stabilityOf(snapshot, []))
      .filter(({ from }) => !composition.has(from))
      .map(({ from, to }) => `${from} → ${to}`),
    deepestCore: named([...cores].filter(([, core]) => core === deepest).map(([id]) => id)),
    tallestStack: tallestChainOf(snapshot, pathOf).map((id) => pathOf.get(id) ?? ""),
    untested: named(snapshot.modules.filter((module) => !module.test && !module.typesOnly && !tested.has(module.id)).map((module) => module.id)),
  };
}
