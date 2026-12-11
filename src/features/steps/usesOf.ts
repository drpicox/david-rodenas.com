import type { Blueprint, PinRef } from "../../platform/blueprint/Blueprint";
import { fits } from "../../platform/blueprint/fits";
import type { Kit } from "../../platform/blueprint/kitOf";
import { flowOrderOf } from "./flowOrderOf";
import { stepsOf } from "./stepsOf";

/** An input a step can be handed from another, and the outputs of the steps above it that it can take. */
export interface Use {
  readonly input: string;
  readonly from: readonly PinRef[];
}

/** The node and every node a wire takes something from it to, however far on. */
function reachedFrom(blueprint: Blueprint, id: string): ReadonlySet<string> {
  const reached = new Set([id]);
  const ahead = [id];
  for (let at = ahead.pop(); at !== undefined; at = ahead.pop())
    for (const wire of blueprint.wires)
      if (wire.from.node === at && !reached.has(wire.to.node)) {
        reached.add(wire.to.node);
        ahead.push(wire.to.node);
      }
  return reached;
}

/**
 * Where a step can take what it works on from, chosen from a list rather
 * than wired: for each input a step can hand it — a table, a graph, a
 * line, a number — the outputs that fit it of every step above it, in the
 * order they stand. Never a step below, nor one it hands anything to,
 * wherever that stands, so that no choice can make a circle.
 */
export function usesOf(blueprint: Blueprint, kit: Kit, id: string): readonly Use[] {
  const kindOf = (node: string) => kit.kinds.get(blueprint.nodes.find((each) => each.id === node)?.kind ?? "");
  const kind = kindOf(id);
  if (!kind) return [];
  const order = flowOrderOf(blueprint);
  const reached = reachedFrom(blueprint, id);
  const above = stepsOf(blueprint, kit).filter((step) => order.indexOf(step.node) < order.indexOf(id) && !reached.has(step.node));
  return kind.inputs
    .filter((pin) => pin.type === "number" || kit.types.get(pin.type)?.writable !== true)
    .map((pin) => ({ input: pin.name, from: above.flatMap((step) => (kindOf(step.node)?.outputs ?? []).filter((output) => fits(kit, output.type, pin.type)).map((output) => ({ node: step.node, pin: output.name }))) }));
}
