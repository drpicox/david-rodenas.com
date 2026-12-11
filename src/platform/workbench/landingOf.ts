import type { Blueprint, PinRef, Wire } from "../blueprint/Blueprint";
import { fits } from "../blueprint/fits";
import type { Kit } from "../blueprint/kitOf";
import { wireRefused } from "../blueprint/edits/wireRefused";

/**
 * What a press on a box does with an output held: a wire into the one input
 * that takes it; a question, which of several; nothing, since it reads it
 * there already; or nothing, and why.
 */
export type Landing =
  | { readonly kind: "wire"; readonly wire: Wire }
  | { readonly kind: "which"; readonly wires: readonly Wire[] }
  | { readonly kind: "there"; readonly wire: Wire }
  | { readonly kind: "refused"; readonly why: string };

/** The words a refusal is said in, as the bench is told them: a box fed by itself, a dial, a box that takes nothing of what is held, one of a kind there is none of. */
interface RefusedWords {
  readonly refused: { readonly itself: string; readonly dial: string };
  cannotTake(box: string, what: string): string;
  readonly foot: { unknown(kind: string): string };
}

/**
 * Where an output held lands on the box pressed next, as a hand that cannot
 * drag a wire to an input, a finger's on a phone, wires one by two presses:
 * into the one input of that box that takes what the output gives, in place
 * of whatever fed it; where several take it, a question, every one in the
 * box's order; but never into an input that reads it there already, which
 * says so where every one does. Refused, in the words the bench is told,
 * where the box is the one held, a dial, which is set by hand, one none of
 * whose inputs takes what the output gives, named by the title it stands
 * under, or one a wire would close a circle through.
 */
export function landingOf(blueprint: Blueprint, kit: Kit, from: PinRef, onto: string, words: RefusedWords): Landing {
  const refused = (why: string): Landing => ({ kind: "refused", why });
  const kindOf = (id: string) => kit.kinds.get(blueprint.nodes.find((node) => node.id === id)?.kind ?? "");
  const node = blueprint.nodes.find((each) => each.id === onto);
  const kind = kindOf(onto);
  if (!node || !kind) return refused(words.foot.unknown(node?.kind ?? onto));
  if (from.node === onto) return refused(words.refused.itself);
  if (kind.role === "dial") return refused(words.refused.dial);
  const type = kindOf(from.node)?.outputs.find((pin) => pin.name === from.pin)?.type ?? "value";
  const taking = kind.inputs.filter((pin) => fits(kit, type, pin.type)).map((pin): Wire => ({ from: { node: from.node, pin: from.pin }, to: { node: onto, pin: pin.name } }));
  if (taking.length === 0) return refused(words.cannotTake(node.title ?? kind.title, kit.types.get(type)?.label ?? type));
  // What fits may still close a circle: the box needs the one held already.
  const why = wireRefused(blueprint, kit, taking[0] as Wire);
  if (why !== null) return refused(why);
  const there = (wire: Wire) => blueprint.wires.some((each) => each.to.node === onto && each.to.pin === wire.to.pin && each.from.node === from.node && each.from.pin === from.pin);
  const open = taking.filter((wire) => !there(wire));
  const [first] = open;
  if (!first) return { kind: "there", wire: taking[0] as Wire };
  return open.length === 1 ? { kind: "wire", wire: first } : { kind: "which", wires: open };
}
