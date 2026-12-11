import type { Scene } from "./sceneOf";

/** A pin found under a point: its node, its name, and which side it is on. */
export interface PinFound {
  readonly node: string;
  readonly pin: string;
  readonly side: "input" | "output";
}

/**
 * The pin nearest a point of the blueprint, if one is within reach: where a
 * wire being dragged is let go. Found from where pins are drawn, not from
 * what is under the pointer on the screen, so a wire dropped a little off a
 * pin still finds it, and a node being drawn over another does not hide it.
 *
 * @param among the pins that may be found: a tap beside a dot holds only an output's, and a dial draws no dot for its input
 */
export function pinAt(scene: Scene, point: { readonly x: number; readonly y: number }, reach = 14, among: (pin: PinFound) => boolean = () => true): PinFound | null {
  let best: PinFound | null = null;
  let nearest = reach;
  for (const { id, box, shape } of scene.nodes)
    for (const [side, pins] of [["input", shape.inputs], ["output", shape.outputs]] as const)
      for (const [pin, at] of pins) {
        const distance = Math.hypot(box.x + at.x - point.x, box.y + at.y - point.y);
        const found = { node: id, pin, side };
        if (distance <= nearest && among(found)) {
          nearest = distance;
          best = found;
        }
      }
  return best;
}
