import { type AgainstStability, againstStabilityOf } from "./againstStabilityOf";
import { boxLinksOf } from "./boxLinksOf";
import { boxOf } from "./boxOf";
import { COMPOSITION } from "./COMPOSITION";
import type { Snapshot } from "./Snapshot";
import { stabilityOf } from "./stabilityOf";

/**
 * The box arrows against Robert C. Martin's rule of stable dependencies that
 * the ratchet holds: every one but the composition's, which has to point at
 * every feature, however unstable. The ratchet counts them and names them
 * from here, so that what it names is always what it counted.
 */
export function arrowsAgainstStabilityOf(snapshot: Snapshot): AgainstStability[] {
  const composition = new Set(COMPOSITION.map(boxOf));
  return againstStabilityOf(boxLinksOf(snapshot), stabilityOf(snapshot, [])).filter(({ from }) => !composition.has(from));
}
