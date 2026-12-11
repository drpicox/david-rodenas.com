import type { Blueprint } from "../Blueprint";
import type { Kit } from "../kitOf";

/**
 * Whether what some nodes give is drawn, however far along their wires, as
 * one series — bars, or lines not split by hand nor by a wire — or is one
 * itself: where a dial that turns them could pool every station into one
 * row of bars, their years stood on one another.
 */
export function reachesOneSeries(blueprint: Blueprint, kit: Kit, from: readonly string[]): boolean {
  const byId = new Map(blueprint.nodes.map((node) => [node.id, node]));
  const oneSeries = (id: string) => {
    const node = byId.get(id);
    const drawn = node && kit.kinds.get(node.kind)?.oneSeries;
    if (!node || !drawn) return false;
    const { unless } = drawn;
    return unless === undefined || (node.values[unless] === undefined && !blueprint.wires.some((wire) => wire.to.node === id && wire.to.pin === unless));
  };
  const passed = new Set(from);
  const ahead = [...from];
  for (let at = ahead.pop(); at !== undefined; at = ahead.pop()) {
    if (oneSeries(at)) return true;
    for (const wire of blueprint.wires)
      if (wire.from.node === at && !passed.has(wire.to.node)) {
        passed.add(wire.to.node);
        ahead.push(wire.to.node);
      }
  }
  return false;
}
