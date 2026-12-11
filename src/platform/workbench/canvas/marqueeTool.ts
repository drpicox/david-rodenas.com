import type { Box } from "./Camera";
import type { Hand, Tool } from "./Tool";

/**
 * A rectangle dragged by a hand with Shift held, from where the press came
 * down to where the hand is, whichever way it goes: what it touches is
 * chosen, each node by its own size, with what was chosen before it was
 * drawn, which it never gives back as it shrinks. Let go of, it is drawn no
 * more, what it took in still chosen; stopped where it is, it gives back
 * what it took in.
 *
 * @param press where on the blueprint it came down, and what was chosen then
 * @param within the nodes a rectangle of the blueprint meets, as the canvas stands them
 */
export function marqueeTool(press: { readonly world: Hand["world"]; readonly chosen: Iterable<string> }, within: (rectangle: Box) => readonly string[]): Tool {
  const before = [...press.chosen];
  return {
    moved: ({ world }) => {
      const rectangle = { x: Math.min(press.world.x, world.x), y: Math.min(press.world.y, world.y), width: Math.abs(world.x - press.world.x), height: Math.abs(world.y - press.world.y) };
      return { chosen: [...new Set([...before, ...within(rectangle)])], rectangle };
    },
    released: () => ({ rectangle: null }),
    stopped: () => ({ chosen: before, rectangle: null }),
  };
}
