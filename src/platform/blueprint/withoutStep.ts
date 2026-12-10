import type { Blueprint, Wire } from "./Blueprint";
import { fits } from "./fits";
import type { Kit } from "./kitOf";

/**
 * The blueprint without a step, the chain it stood in joined again: each
 * input it fed is fed instead from what fed the step, through the first of
 * its inputs, in the order its kind has them, that was fed what that input
 * takes, so that a filter taken out leaves the picture after it reading the
 * table before it, where taking it away would have left the picture with
 * nothing. An input nothing that fed the step fits, as a figure read off a
 * trend, is left with nothing, as a node taken away leaves it. A step put in
 * after an output and taken out again leaves the blueprint as it was.
 */
export function withoutStep(blueprint: Blueprint, kit: Kit, id: string): Blueprint {
  const kindOf = (node: string) => kit.kinds.get(blueprint.nodes.find((each) => each.id === node)?.kind ?? "");
  const typeOf = (wire: Wire) => kindOf(wire.from.node)?.outputs.find((pin) => pin.name === wire.from.pin)?.type;
  const into = blueprint.wires.filter((wire) => wire.to.node === id);
  const fed = (kindOf(id)?.inputs ?? []).flatMap((pin) => into.filter((wire) => wire.to.pin === pin.name));
  const wires = blueprint.wires.flatMap((wire): Wire[] => {
    if (wire.to.node === id) return [];
    if (wire.from.node !== id) return [wire];
    const reader = kindOf(wire.to.node)?.inputs.find((pin) => pin.name === wire.to.pin);
    const source = reader && fed.find((each) => {
      const type = typeOf(each);
      return type !== undefined && fits(kit, type, reader.type);
    });
    return source ? [{ from: source.from, to: wire.to }] : [];
  });
  return { nodes: blueprint.nodes.filter((node) => node.id !== id), wires };
}
