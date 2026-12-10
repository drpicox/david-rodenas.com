import type { Blueprint, PinRef, PlacedNode, Wire } from "./Blueprint";
import { fits } from "./fits";
import type { Kit } from "./kitOf";

/**
 * The blueprint with a step put in after an output: the node, standing where
 * it is put, wired from the output into the input asked for, or else the
 * first of its inputs that takes what the output gives; and, where it gives
 * that again, as a step on the way does, a table for a table, every input
 * the output fed is fed from the step instead, where it takes what the step
 * gives, so that whatever read the output reads the step. A filter put in
 * after a table is then read by the picture and the figure that read the
 * table, where the readers who tried the blueprints found the one they had
 * added standing loose, keeping its rows where no one looked. A picture or a
 * statistic, which takes what the output gives and gives something else, is
 * only set beside it. One edit, which one Undo takes back whole. Says which
 * nodes read the step now, none where it was set beside the output; and
 * nothing at all where none of its inputs takes what the output gives, a
 * dial takes no wire, a note is a remark wired to nothing, or there is no
 * such output.
 */
export function withStepAfter(blueprint: Blueprint, kit: Kit, after: PinRef, node: PlacedNode, into?: string): { readonly blueprint: Blueprint; readonly readers: readonly string[] } | null {
  const kindOf = (id: string) => kit.kinds.get(blueprint.nodes.find((each) => each.id === id)?.kind ?? "");
  const given = kindOf(after.node)?.outputs.find((pin) => pin.name === after.pin)?.type;
  const kind = kit.kinds.get(node.kind);
  if (given === undefined || !kind || kind.role === "dial" || kind.role === "note") return null;
  const input = kind.inputs.find((pin) => (into === undefined ? fits(kit, given, pin.type) : pin.name === into));
  if (!input) return null;
  const out = kind.role === "step" ? kind.outputs.find((pin) => pin.type === given) : undefined;
  const taken = (wire: Wire): boolean => {
    if (!out || wire.from.node !== after.node || wire.from.pin !== after.pin) return false;
    const reader = kindOf(wire.to.node)?.inputs.find((pin) => pin.name === wire.to.pin);
    return reader !== undefined && fits(kit, out.type, reader.type);
  };
  const wires = blueprint.wires.map((wire) => (out && taken(wire) ? { from: { node: node.id, pin: out.name }, to: wire.to } : wire));
  return {
    blueprint: { nodes: [...blueprint.nodes, node], wires: [...wires, { from: after, to: { node: node.id, pin: input.name } }] },
    readers: [...new Set(blueprint.wires.filter(taken).map((wire) => wire.to.node))],
  };
}
