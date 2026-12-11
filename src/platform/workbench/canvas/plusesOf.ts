import type { Wire } from "../../blueprint/Blueprint";
import type { Point } from "../../blueprint/layout/nodeShapeOf";
import type { WireDrawn } from "./sceneOf";

/** A ＋ on a wire: the wire, and where it stands, halfway along it, in the blueprint's own units. */
export interface Plus {
  readonly wire: Wire;
  readonly at: Point;
}

/** What a canvas stands ＋s on: the wires out of the one node chosen, the wire chosen, and the wire under the pointer, where there are such. */
export interface PlusesAsked {
  readonly chosen: string | null;
  readonly wire: Wire | null;
  readonly pointed: Wire | null;
}

/** The same wire: an input is fed by one wire at most, so the input it goes into tells it apart. */
const same = (one: Wire | null, other: Wire) => one !== null && one.to.node === other.to.node && one.to.pin === other.to.pin;

/**
 * The ＋s a canvas shows, where a step can be put in after what a wire
 * carries, as the reader who looked for a way to drop a filter onto a wire
 * expected: one on every wire out of the one node chosen, on the wire chosen
 * and on the wire under the pointer, once each. None on a wire out of what
 * nothing can come after, a dial, which a hand wires into what it turns.
 * Each stands halfway along its wire, which is drawn as a curve that leaves
 * and arrives level by the same reach, so that its middle is the middle of
 * its two ends.
 */
export function plusesOf(wires: readonly WireDrawn[], asked: PlusesAsked, followable: (id: string) => boolean): readonly Plus[] {
  return wires
    .filter(({ wire }) => (wire.from.node === asked.chosen || same(asked.wire, wire) || same(asked.pointed, wire)) && followable(wire.from.node))
    .map(({ wire, from, to }) => ({ wire, at: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 } }));
}
