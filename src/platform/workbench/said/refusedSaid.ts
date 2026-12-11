import type { Blueprint, Wire } from "../../blueprint/Blueprint";
import type { Kit } from "../../blueprint/kitOf";
import { wireRefused } from "../../blueprint/edits/wireRefused";

/**
 * Why a wire a hand draws cannot be, as a bench says it, or nothing when it
 * can: wireRefused's reason, but where that names the parts of a blueprint
 * — a node that would feed itself, a dial, which takes no wire — in the
 * words the bench is told. The rest name none.
 */
export function refusedSaid(blueprint: Blueprint, kit: Kit, wire: Wire, phrases: { readonly refused: { readonly itself: string; readonly dial: string } }): string | null {
  const refused = wireRefused(blueprint, kit, wire);
  if (refused === null) return null;
  if (wire.from.node === wire.to.node) return phrases.refused.itself;
  const into = blueprint.nodes.find((node) => node.id === wire.to.node);
  return into && kit.kinds.get(into.kind)?.role === "dial" ? phrases.refused.dial : refused;
}
