import type { NodeResult } from "../blueprint/Evaluation";
import { footOf } from "../blueprint/footOf";

/**
 * The line at a node's foot, as a bench says it: footOf's, but where that
 * names the parts of a blueprint — what a node lacks a wire into, a kind of
 * node not known — in the words the bench is told.
 */
export function footSaid(
  result: NodeResult | undefined,
  kind: string,
  phrases: { readonly foot: { missing(pins: readonly string[]): string; unknown(kind: string): string } },
): { readonly said: string; readonly trouble: boolean } {
  if (result?.state === "missing") return { said: phrases.foot.missing(result.pins), trouble: true };
  if (result?.state === "unknown") return { said: phrases.foot.unknown(kind), trouble: true };
  return footOf(result, kind);
}
