import type { Blueprint, PlacedNode } from "../Blueprint";

/**
 * The blueprint with one more node, last, so it is drawn over the rest; or,
 * where it is to stand beside another, right after that one, since the
 * board shows its pictures, and the text its lines, in the order of the
 * nodes: a note about a picture is read beside it there.
 */
export function withNode(blueprint: Blueprint, node: PlacedNode, after?: string): Blueprint {
  const at = blueprint.nodes.findIndex((each) => each.id === after);
  return { ...blueprint, nodes: at < 0 ? [...blueprint.nodes, node] : [...blueprint.nodes.slice(0, at + 1), node, ...blueprint.nodes.slice(at + 1)] };
}
