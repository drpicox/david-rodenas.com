import type { Hand, Tool } from "./Tool";

/** How far, in pixels on the screen, a hand pressing empty space may wander and still have pressed it, not dragged the view: as far as a hand trembles. */
const TREMOR = 3;

/**
 * The canvas moved about by a hand dragging its empty space, as a map is:
 * the view follows the hand from where it looked as the press came down. A
 * press that never wandered further than a hand trembles is a press on
 * nothing, which lets go, once let go of, of whatever was chosen.
 *
 * @param press where on the screen it came down, and where the view looked from then
 */
export function panTool(press: { readonly screen: Hand["screen"]; readonly look: Hand["screen"] }): Tool {
  let moved = false;
  return {
    moved: ({ screen }) => {
      moved ||= Math.hypot(screen.x - press.screen.x, screen.y - press.screen.y) > TREMOR;
      return { look: { x: press.look.x + screen.x - press.screen.x, y: press.look.y + screen.y - press.screen.y } };
    },
    released: () => (moved ? {} : { chosen: [] }),
    stopped: () => ({}),
  };
}
