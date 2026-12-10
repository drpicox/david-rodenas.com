import { reachedByTests } from "./reachedByTests";
import type { Snapshot } from "./Snapshot";

/**
 * The files that ship with something in them to run that no test imports
 * directly: not a test, not a file of types only, and named by no test's
 * imports. The ratchet counts them and names them from here, so that what it
 * names is always what it counted.
 */
export function untestedOf(snapshot: Snapshot): Snapshot["modules"][number][] {
  const tested = reachedByTests(snapshot);
  return snapshot.modules.filter((module) => !module.test && !module.typesOnly && !tested.has(module.id));
}
