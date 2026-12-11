import type { Blueprint } from "../../blueprint/Blueprint";
import { movedBy } from "../../blueprint/edits/movedBy";
import type { Hand, Tool } from "./Tool";

/** How far, in the blueprint's units, along and down together, the nodes may be pulled and still stand where they stood: a hand that pressed one to choose it trembles. */
const TREMOR = 2;

/**
 * The nodes chosen dragged by a hand, by one of them pressed: shown
 * following it, all by the same amount, from where they stood as the press
 * came down; let go of, they stand there, as one step to undo, however many
 * moves it took. A hand that never pulled them further than it trembles
 * moved nothing; once it has, they follow it all the way, though it comes
 * back near where it came down.
 *
 * @param press where on the blueprint it came down, the nodes it drags, and the blueprint as it stood then
 */
export function moveTool(press: { readonly world: Hand["world"]; readonly ids: readonly string[]; readonly before: Blueprint }): Tool {
  let moved = false;
  /** The nodes where the hand has them: by whole units, as a blueprint writes where a node stands. */
  const following = ({ world }: Hand) => movedBy(press.before, press.ids, Math.round(world.x - press.world.x), Math.round(world.y - press.world.y));
  return {
    moved: (hand) => {
      moved ||= Math.abs(Math.round(hand.world.x - press.world.x)) + Math.abs(Math.round(hand.world.y - press.world.y)) > TREMOR;
      return moved ? { shown: following(hand) } : {};
    },
    released: (hand) => (moved ? { edit: following(hand) } : {}),
    stopped: () => ({ shown: null }),
  };
}
