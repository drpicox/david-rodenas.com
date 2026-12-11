import type { Blueprint, PinRef, Wire } from "../blueprint/Blueprint";
import type { Kit } from "../blueprint/kitOf";

/**
 * The output of a step that a wire just run hands what it gives on, where
 * nothing reads it yet: what a hand running wires press by press, which
 * cannot drag one, runs on from next, so that the press after puts the step
 * in the chain — Marta put a Keep rows standing on its own between two steps
 * by three presses, at the canvas as at the LCARS display. None of a step
 * that takes the same through another input too, a join, whose other side is
 * what comes next; nor of a picture, a statistic, or anything else.
 */
export function passedOnOf(blueprint: Blueprint, kit: Kit, wire: Wire): PinRef | null {
  const node = blueprint.nodes.find((each) => each.id === wire.to.node);
  const kind = node && kit.kinds.get(node.kind);
  const type = kind?.inputs.find((pin) => pin.name === wire.to.pin)?.type;
  if (!kind || kind.role !== "step" || kind.inputs.filter((pin) => pin.type === type).length !== 1) return null;
  const read = (pin: string) => blueprint.wires.some((each) => each.from.node === wire.to.node && each.from.pin === pin);
  const out = kind.outputs.find((pin) => pin.type === type && !read(pin.name));
  return out ? { node: wire.to.node, pin: out.name } : null;
}
