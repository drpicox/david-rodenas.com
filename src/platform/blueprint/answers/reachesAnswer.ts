import type { Blueprint } from "../Blueprint";
import type { Kit } from "../kitOf";

/**
 * Whether a node is on the way to an answer of the board: a picture it
 * paints, or a node a wire brings, however far round, to one. One that is
 * not changes no answer, whatever is done to it: what the readers who tried
 * the blueprints could not see of a filter they had added, which kept its
 * rows where no one looked while the picture and the figure stayed as they
 * were.
 */
export function reachesAnswer(blueprint: Blueprint, kit: Kit, id: string): boolean {
  const paints = (node: string) => kit.kinds.get(blueprint.nodes.find((each) => each.id === node)?.kind ?? "")?.role === "paint";
  const passed = new Set([id]);
  const ahead = [id];
  for (let at = ahead.pop(); at !== undefined; at = ahead.pop()) {
    if (paints(at)) return true;
    for (const wire of blueprint.wires)
      if (wire.from.node === at && !passed.has(wire.to.node)) {
        passed.add(wire.to.node);
        ahead.push(wire.to.node);
      }
  }
  return false;
}
