import { NODE } from "../../blueprint/layout/NODE";
import type { Point } from "../../blueprint/layout/nodeShapeOf";
import type { Scene } from "./sceneOf";

/** How far apart two nodes stand at the least, to be seen as two. */
const APART = 12;
/** How far down, and then up, each place tried is from the last: two rows of a node. */
const STEP = NODE.row * 2;

/**
 * The nearest place to one asked for where a node that big stands clear of
 * every other: the place asked for, if nothing stands there; otherwise a
 * little further down the same column, then as far up, two rows of a node at
 * a time — so a node added stands where it was meant to, or as near it as
 * there is room, and never on another. It used to give up after forty tries
 * and stand where it was asked after all, on whatever stood there, in a
 * column taller than forty tries reach.
 */
export function freeSpot(scene: Scene, asked: Point, size: { readonly width: number; readonly height: number }): Point {
  const x = Math.round(asked.x);
  const column = scene.nodes.map(({ box }) => box).filter((box) => x + size.width + APART > box.x && box.x + box.width + APART > x);
  const clear = (y: number) => column.every((box) => y + size.height + APART <= box.y || box.y + box.height + APART <= y);
  // Past the last node of the column, down or up, there is always room: the search ends there at the furthest.
  for (let step = 0; ; step += 1) {
    const y = Math.round(asked.y + (step % 2 === 1 ? 1 : -1) * Math.ceil(step / 2) * STEP);
    if (clear(y)) return { x, y };
  }
}
