import type { Blueprint } from "../../blueprint/Blueprint";
import type { Box } from "./Camera";

/** A point, in whichever units it is said in. */
type At = { readonly x: number; readonly y: number };

/**
 * Where a hand is as it moves, or as it lets go: on the screen, in its
 * pixels, where how far it wandered is measured, as a hand feels it; and on
 * the blueprint, in its own units, where what it holds would go, and how far
 * from a pin it still finds it there: a fingertip is wider than a pointer.
 */
export interface Hand {
  readonly screen: At;
  readonly world: At;
  readonly reach: number;
}

/**
 * What a hand's gesture asks of the canvas as it moves, as it lets go, or
 * stopped where it is: each only where it is asked. The canvas does it, and
 * draws what it did; what a gesture decides is decided apart from the page,
 * so that it can be read, and tested, without one.
 */
export interface Done {
  /** Where the view looks from now, in its pixels: the canvas moved about under the hand. */
  readonly look?: At;
  /** The blueprint shown while the hand holds it, as it would be let go; nothing, as it stands. */
  readonly shown?: Blueprint | null;
  /** The blueprint as the hand left it: one step, kept for undoing, and shown as it stands. */
  readonly edit?: Blueprint;
  /** The nodes chosen from now on, and nothing else. */
  readonly chosen?: readonly string[];
  /** The rectangle a hand drags, on the blueprint; nothing, once it is not drawn. */
  readonly rectangle?: Box | null;
}

/**
 * A gesture of a hand on the canvas, from the press that began it until it
 * is let go of: what each move does, what letting go does, and what
 * stopping it where it is gives back, writing nothing, which Escape does,
 * and the whole window given back. Whatever else cuts it short lets it go
 * without asking it: a key pressed meanwhile, done to what the hand chose
 * by then, so that Delete takes out what a rectangle took in; another
 * blueprint opened, where nothing of the last means anything; a second
 * finger come down to pinch; a press the browser takes back.
 */
export interface Tool {
  moved(hand: Hand): Done;
  released(hand: Hand): Done;
  stopped(): Done;
}
