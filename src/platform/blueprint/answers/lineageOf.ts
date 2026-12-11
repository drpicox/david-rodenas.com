import type { Blueprint } from "../Blueprint";

/**
 * What a node stands on: itself, and every node a wire brings something
 * from into it, however far back — the steps a picture is made of, which
 * the readers who tried the blueprints followed back by eye, wire by wire,
 * to find the one that works it out. The wires it stands on are the wires
 * into these nodes, every one of which comes from one of them, since that is
 * how they were found; nothing, for a node that is not there.
 */
export function lineageOf(blueprint: Blueprint, id: string): ReadonlySet<string> {
  if (!blueprint.nodes.some((node) => node.id === id)) return new Set();
  const nodes = new Set([id]);
  const back = [id];
  for (let at = back.pop(); at !== undefined; at = back.pop())
    for (const wire of blueprint.wires)
      if (wire.to.node === at && !nodes.has(wire.from.node)) {
        nodes.add(wire.from.node);
        back.push(wire.from.node);
      }
  return nodes;
}
