import type { PinRef } from "../../blueprint/Blueprint";
import { NODE } from "../../blueprint/layout/NODE";
import type { NodeShape, Point } from "../../blueprint/layout/nodeShapeOf";
import { freeSpot } from "./freeSpot";
import type { Scene } from "./sceneOf";

/** How far to the right of what feeds it a next step stands: the gap the tidying leaves between two columns. */
const ACROSS = 80;
/** How far a node stands at the least from the node on the other end of its wire: a dial from the input it turns, a node let go of with a wire from the node it is wired to. */
const BESIDE = 48;

/**
 * What a node about to be added is to stand beside: after what feeds it,
 * wired from these outputs into one of its inputs; before the input it
 * feeds, wired from one of its outputs; under a node it is about, as a note
 * is, with no wire; or where a hand asked, with no wire. A hand that let a
 * wire go in empty space says where too.
 */
export type Placing =
  | { readonly after: readonly PinRef[]; readonly into: string; readonly at?: Point }
  | { readonly before: PinRef; readonly out: string; readonly at?: Point }
  | { readonly below: string; readonly at: Point }
  | { readonly at: Point };

/**
 * Where a node about to be added stands, as the data flows from left to
 * right: after what feeds it, a column to its right, the wire from the first
 * running level; before the input it feeds, to its left, its wire level —
 * where a dial stands beside the input it turns; where a hand let a wire go,
 * the wire's end there, but on the side of the wire the data flows from;
 * under a node it is about, from its left edge, a row of a node below it,
 * close enough to be read with it; or where a hand asked, its title under
 * the pointer. Wherever that is, never on another node: down its column, or
 * up, to the nearest place with room.
 */
export function spotFor(scene: Scene, placing: Placing, shape: NodeShape): Point {
  return freeSpot(scene, wished(scene, placing, shape), shape);
}

/** Where a node would stand if nothing stood in its way. */
function wished(scene: Scene, placing: Placing, shape: NodeShape): Point {
  if ("after" in placing) return after(scene, placing, shape);
  if ("before" in placing) return before(scene, placing, shape);
  const about = "below" in placing ? scene.around([placing.below]) : null;
  if (about) return { x: about.x, y: about.y + about.height + NODE.row };
  return { x: placing.at.x, y: placing.at.y - NODE.header / 2 };
}

/** Fed by some outputs: the wire's end where a hand let it go, or a column to the right of what feeds it, level with the first; never to the left of what feeds it. */
function after(scene: Scene, { after: from, into, at }: Extract<Placing, { readonly after: unknown }>, shape: NodeShape): Point {
  const feeds = scene.around(from.map((output) => output.node));
  const pin = shape.inputs.get(into)?.y ?? NODE.header / 2;
  if (!feeds) return at ? { x: at.x, y: at.y - pin } : { x: 0, y: 0 };
  const right = feeds.x + feeds.width;
  if (at) return { x: Math.max(at.x, right + BESIDE), y: at.y - pin };
  const [first] = from;
  const level = first ? scene.pin(first.node, first.pin, "output") : null;
  return { x: right + ACROSS, y: (level?.y ?? feeds.y) - pin };
}

/** Feeding an input: its output's end where a hand let the wire go, or to the left of the input, level with it; never to the right of what it feeds. */
function before(scene: Scene, { before: into, out, at }: Extract<Placing, { readonly before: unknown }>, shape: NodeShape): Point {
  const fed = scene.around([into.node]);
  const pin = shape.outputs.get(out)?.y ?? NODE.header / 2;
  if (!fed) return at ? { x: at.x - shape.width, y: at.y - pin } : { x: 0, y: 0 };
  const left = fed.x - BESIDE - shape.width;
  if (at) return { x: Math.min(at.x - shape.width, left), y: at.y - pin };
  return { x: left, y: (scene.pin(into.node, into.pin, "input")?.y ?? fed.y) - pin };
}
