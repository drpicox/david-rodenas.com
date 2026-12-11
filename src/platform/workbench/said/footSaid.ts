import type { NodeResult } from "../../blueprint/Evaluation";
import { footOf } from "../../blueprint/run/footOf";

/**
 * The line at a node's foot, as a bench says it: footOf's, the node that
 * holds it back named by its title, but where that names a part of a
 * blueprint — a kind of node not known — in the words the bench is told.
 */
export function footSaid(
  result: NodeResult | undefined,
  kind: string,
  phrases: { readonly foot: { unknown(kind: string): string } },
  holder?: string,
  noAnswer = false,
): { readonly said: string; readonly trouble: boolean } {
  if (result?.state === "unknown") return { said: phrases.foot.unknown(kind), trouble: true };
  return footOf(result, kind, holder, noAnswer);
}
