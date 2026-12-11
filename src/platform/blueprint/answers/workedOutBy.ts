import type { Blueprint } from "../Blueprint";
import type { Kit } from "../kitOf";

/**
 * The node that works out what a picture of the board shows: the node that
 * hands it over, along the wire into what the picture shows as it is handed
 * it (`NodeKind.shows`) — the trend, for the number that shows its change
 * each decade; otherwise the picture's own, which draws it, as a chart draws
 * a table, or shows what is written on it by hand. Every reader who tried
 * the blueprints was taken by the board to the number, and had to follow its
 * wire back to the trend that works it out.
 *
 * None where what the picture shows is handed nothing — no wire into it,
 * nothing written on it that a hand can write, nothing it starts with — as a
 * run finds it lacking: a number nothing fed was said to be drawn by its own
 * node, which draws nothing.
 */
export function workedOutBy(blueprint: Blueprint, kit: Kit, id: string): string | null {
  const node = blueprint.nodes.find((each) => each.id === id);
  const kind = kit.kinds.get(node?.kind ?? "");
  const shown = kind?.inputs.find((pin) => pin.name === kind.shows);
  if (!node || !shown) return id;
  const wire = blueprint.wires.find((each) => each.to.node === id && each.to.pin === shown.name);
  if (wire) return wire.from.node;
  const written = node.values[shown.name] !== undefined && kit.types.get(shown.type)?.writable === true;
  return written || shown.initial !== undefined ? id : null;
}
