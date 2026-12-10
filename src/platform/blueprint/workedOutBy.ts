import type { Blueprint } from "./Blueprint";
import type { Kit } from "./kitOf";

/**
 * The node that works out what a picture of the board shows: the node that
 * hands it over, along the wire into what the picture shows as it is handed
 * it (`NodeKind.shows`) — the trend, for the number that shows its change
 * each decade; otherwise the picture's own, which draws it, as a chart draws
 * a table, or shows what is written on it by hand. Every reader who tried
 * the blueprints was taken by the board to the number, and had to follow its
 * wire back to the trend that works it out.
 */
export function workedOutBy(blueprint: Blueprint, kit: Kit, id: string): string {
  const shows = kit.kinds.get(blueprint.nodes.find((node) => node.id === id)?.kind ?? "")?.shows;
  return blueprint.wires.find((wire) => wire.to.node === id && wire.to.pin === shows)?.from.node ?? id;
}
