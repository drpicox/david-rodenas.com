import type { Blueprint, Wire } from "../Blueprint";
import { fits } from "../fits";
import type { Kit } from "../kitOf";

/**
 * The blueprint without a step, the chain it stood in joined again: each
 * input it fed is fed instead from what fed the step, through the one input
 * of the step whose feed fits there — a table for a table, the graph of the
 * source for the table of its files — so that a filter taken out leaves the
 * picture after it reading the table before it, where taking it away would
 * have left the picture with nothing. What only sets the step, a dial that
 * chooses its column or its value, hands nothing on, though its value
 * becomes a number or words wherever one is taken. An input nothing that fed
 * the step fits, as a figure read off a trend, is left with nothing, as a
 * node taken away leaves it; and so is one that two of them fit, as a join's
 * two tables, which of the two it would read being a guess. A step put in
 * after an output and taken out again leaves the blueprint as it was.
 */
export function withoutStep(blueprint: Blueprint, kit: Kit, id: string): Blueprint {
  const kindOf = (node: string) => kit.kinds.get(blueprint.nodes.find((each) => each.id === node)?.kind ?? "");
  const typeOf = (wire: Wire) => kindOf(wire.from.node)?.outputs.find((pin) => pin.name === wire.from.pin)?.type;
  const fed = blueprint.wires.filter((wire) => wire.to.node === id && kindOf(wire.from.node)?.role !== "dial");
  const wires = blueprint.wires.flatMap((wire): Wire[] => {
    if (wire.to.node === id) return [];
    if (wire.from.node !== id) return [wire];
    const reader = kindOf(wire.to.node)?.inputs.find((pin) => pin.name === wire.to.pin);
    const sources = reader
      ? fed.filter((each) => {
          const type = typeOf(each);
          return type !== undefined && fits(kit, type, reader.type);
        })
      : [];
    const [source] = sources;
    return source && sources.length === 1 ? [{ from: source.from, to: wire.to }] : [];
  });
  return { nodes: blueprint.nodes.filter((node) => node.id !== id), wires };
}
