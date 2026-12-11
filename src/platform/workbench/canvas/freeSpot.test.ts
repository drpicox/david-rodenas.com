import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import { NODE } from "../../blueprint/layout/NODE";
import { nodeShapeOf } from "../../blueprint/layout/nodeShapeOf";
import { freeSpot } from "./freeSpot";
import { sceneOf } from "./sceneOf";

const nights = nodeShapeOf(aKit.kinds.get("nights"));
const size = { width: NODE.width, height: nights.height };
/** Two rows of a node: how far a place is tried down, and then up, at a time. */
const STEP = NODE.row * 2;

describe("the nearest free place to one asked for", () => {
  it("is the place asked for, rounded, when nothing stands there", () => {
    const scene = sceneOf({ nodes: [{ id: "a", kind: "nights", x: 0, y: 0, values: {} }], wires: [] }, aKit);
    expect(freeSpot(scene, { x: 400.4, y: 19.6 }, size)).toEqual({ x: 400, y: 20 });
  });

  it("is, when a node stands there, the nearest place down the same column clear of it, and then up", () => {
    const one = sceneOf({ nodes: [{ id: "a", kind: "nights", x: 0, y: 0, values: {} }], wires: [] }, aKit);
    const down = freeSpot(one, { x: 0, y: 0 }, size);
    expect(down.x).toBe(0);
    expect(down.y).toBeGreaterThanOrEqual(nights.height + 12);
    expect(down.y % STEP).toBe(0);
    const walled = sceneOf(
      {
        nodes: [
          { id: "a", kind: "nights", x: 0, y: 0, values: {} },
          { id: "below", kind: "nights", x: 0, y: 140, values: {} },
          { id: "further", kind: "nights", x: 0, y: 280, values: {} },
        ],
        wires: [],
      },
      aKit,
    );
    const up = freeSpot(walled, { x: 0, y: 0 }, size);
    expect(up.x).toBe(0);
    expect(up.y + size.height + 12).toBeLessThanOrEqual(0);
  });

  it("never stands a node on another, however long the column it is asked in: past its last node there is room", () => {
    const apart = nights.height + 12;
    const column = Array.from({ length: 16 }, (_, at) => ({ id: `n${at}`, kind: "nights", x: 0, y: at * apart, values: {} }));
    const scene = sceneOf({ nodes: column, wires: [] }, aKit);
    const spot = freeSpot(scene, { x: 0, y: 8 * apart }, size);
    const on = scene.nodes.filter(({ box }) => spot.y < box.y + box.height && box.y < spot.y + size.height).map(({ id }) => id);
    expect(on).toEqual([]);
    expect(spot.y, "the nearer end of the column: its foot, below the ninth of sixteen").toBeGreaterThanOrEqual(16 * apart);
  });

  it("keeps a node it places clear of every other by a gap, a dial's narrower box included", () => {
    const scene = sceneOf({ nodes: [{ id: "dial", kind: "dial", x: 0, y: 0, values: {} }], wires: [] }, aKit);
    expect(freeSpot(scene, { x: NODE.dial + 12, y: 0 }, size)).toEqual({ x: NODE.dial + 12, y: 0 });
    expect(freeSpot(scene, { x: NODE.dial + 4, y: 0 }, size).y).not.toBe(0);
  });
});
