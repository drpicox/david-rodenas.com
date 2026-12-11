import type { Blueprint, Wire } from "../../platform/blueprint/Blueprint";
import type { Kit } from "../../platform/blueprint/kitOf";
import { wireRefused } from "../../platform/blueprint/edits/wireRefused";
import { refusedSaid } from "../../platform/workbench/said/refusedSaid";

/** One end of a conduit to be run: the module, and its pin where the hand said which. */
export interface JoinEnd {
  readonly node: string;
  readonly pin?: string;
}

export interface Joins {
  /** Every conduit that could be run, the ends being what they are. */
  readonly wires: readonly Wire[];
  /** The one to run without asking: the only one there is. */
  readonly plain: Wire | null;
  /** Why none can be, in words; nothing when one can. */
  readonly refused: string | null;
}

/** What a bench calls the parts of a blueprint a refusal names: a node that would feed itself, a dial, which takes no wire, a kind there is none of. */
export interface JoinsSaid {
  readonly refused: { readonly itself: string; readonly dial: string };
  readonly foot: { readonly unknown: (kind: string) => string };
}

/**
 * The conduits that could be run from one module into another, on a display
 * where a hand says the two modules and not always the pins: a module shows
 * a port only for what is wired, so what is let go on a module is let go on
 * all of its inputs at once. Every pair of an output and an input that a
 * wire may join is one — but not the conduit already there. Where there is
 * only one, it is run without asking; where there are several, which is
 * asked, as the canvas asks, though nothing feeds one of them yet: the hand
 * may mean it to take the place of what feeds another. Where there is none,
 * why not is said in the words a wire is refused in, the parts of a
 * blueprint they name in the words given, where they are: the display said
 * a node, where it says module.
 */
export function joinsOf(blueprint: Blueprint, kit: Kit, from: JoinEnd, to: JoinEnd, said?: JoinsSaid): Joins {
  const nodeOf = (id: string) => blueprint.nodes.find((node) => node.id === id);
  const kindOf = (id: string) => kit.kinds.get(nodeOf(id)?.kind ?? "");
  const none = (refused: string): Joins => ({ wires: [], plain: null, refused });
  const unknown = (kind: string) => said?.foot.unknown(kind) ?? `there is no kind of node called ${kind}`;
  for (const end of [from, to]) if (!kindOf(end.node)) return none(unknown(nodeOf(end.node)?.kind ?? end.node));
  const outs = from.pin === undefined ? (kindOf(from.node)?.outputs ?? []).map((pin) => pin.name) : [from.pin];
  const ins = to.pin === undefined ? (kindOf(to.node)?.inputs ?? []).map((pin) => pin.name) : [to.pin];
  if (outs.length === 0) return none(`${kindOf(from.node)?.title} gives nothing to run a conduit from`);
  if (ins.length === 0) return none(`${kindOf(to.node)?.title} takes nothing`);

  const all = outs.flatMap((out) => ins.map((into): Wire => ({ from: { node: from.node, pin: out }, to: { node: to.node, pin: into } })));
  const refusals = all.map((wire) => (said ? refusedSaid(blueprint, kit, wire, said) : wireRefused(blueprint, kit, wire)));
  const fed = (wire: Wire) => blueprint.wires.find((each) => each.to.node === wire.to.node && each.to.pin === wire.to.pin);
  const there = (wire: Wire) => fed(wire)?.from.node === wire.from.node && fed(wire)?.from.pin === wire.from.pin;
  const fitting = all.filter((_, at) => refusals[at] === null);
  const wires = fitting.filter((wire) => !there(wire));
  if (wires.length === 0) return none(fitting.length > 0 ? "it feeds it there already" : (refusals[0] ?? "nothing fits"));
  return { wires, plain: wires.length === 1 ? (wires[0] ?? null) : null, refused: null };
}
