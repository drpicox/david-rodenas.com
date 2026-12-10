import { NODE } from "../blueprint/NODE";
import type { Point } from "../blueprint/nodeShapeOf";
import type { Scene } from "./sceneOf";

/** How far apart two nodes stand at the least, to be seen as two. */
const APART = 12;
/** How many places, down and up by turns, are tried before standing where asked after all. */
const TRIES = 40;

/**
 * The nearest place to one asked for where a node that big stands clear of
 * every other: the place asked for, if nothing stands there; otherwise a
 * little further down the same column, then as far up, two rows of a node at
 * a time — so a node added stands where it was meant to, or as near it as
 * there is room, and never on another.
 */
export function freeSpot(scene: Scene, asked: Point, size: { readonly width: number; readonly height: number }): Point {
  const x = Math.round(asked.x);
  const clear = (y: number) => scene.nodes.every(({ box }) => x + size.width + APART <= box.x || box.x + box.width + APART <= x || y + size.height + APART <= box.y || box.y + box.height + APART <= y);
  for (let step = 0; step < TRIES; step += 1) {
    const y = Math.round(asked.y + (step % 2 === 1 ? 1 : -1) * Math.ceil(step / 2) * NODE.row * 2);
    if (clear(y)) return { x, y };
  }
  return { x, y: Math.round(asked.y) };
}
