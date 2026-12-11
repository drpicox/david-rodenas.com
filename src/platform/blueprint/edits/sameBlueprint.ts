import type { Blueprint, PlacedNode, Wire } from "../Blueprint";

const sameNode = (one: PlacedNode, other: PlacedNode): boolean => {
  const written = Object.keys(one.values);
  return (
    one.id === other.id &&
    one.kind === other.kind &&
    one.x === other.x &&
    one.y === other.y &&
    one.title === other.title &&
    written.length === Object.keys(other.values).length &&
    written.every((pin) => pin in other.values && one.values[pin] === other.values[pin])
  );
};

const wireSaid = ({ from, to }: Wire) => `${from.node}\u0000${from.pin}\u0000${to.node}\u0000${to.pin}`;

/**
 * Whether two blueprints are one to whoever looks at them, though they are
 * two objects: every node where it stood, called and written as it was, in
 * the order its text has them, and every wire running where it ran. What
 * order the values of a node or the wires were written in is nobody's to
 * see, and a node moved is, so that moving one is an edit.
 */
export function sameBlueprint(one: Blueprint, other: Blueprint): boolean {
  if (one === other) return true;
  if (one.nodes.length !== other.nodes.length || one.wires.length !== other.wires.length) return false;
  if (!one.nodes.every((node, at) => sameNode(node, other.nodes[at] as PlacedNode))) return false;
  const [these, those] = [new Set(one.wires.map(wireSaid)), new Set(other.wires.map(wireSaid))];
  return these.size === those.size && [...these].every((wire) => those.has(wire));
}
