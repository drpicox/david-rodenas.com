import { type WorkbenchSaid, workbenchSaid } from "./workbenchSaid";

/** What the line along the top of the canvas shows. */
export interface Status {
  /** On its left: what a hand is in the middle of; or else what was just done, or refused; or else what can be done with what is chosen; or else how to begin, which, under fingers on a canvas in the page, comes before anything but a hand's. Under fingers, it talks of taps. */
  readonly said: string;
  /** Whether that is only how to begin, to be said quieter than something that happened. */
  readonly resting: boolean;
  /** On its right: what is under the pointer, or nothing. */
  readonly pointed: string;
}

/**
 * What the line along the top of the canvas shows, from what there is to say:
 * what was told of the last thing done, which is kept until the next is;
 * what a hand is in the middle of, a menu open, said while it lasts and over
 * what was done, which comes back once it is over; what can be done with
 * what is chosen, a wire, said only while nothing has been done since it was
 * chosen, since a press that chooses it begins with nothing told, so what is
 * done next is said over it; and what is under the pointer, said apart, so a
 * pointer going over the canvas never wipes what happened — the line used to
 * be one sentence, and whatever came last took it. How to begin is said only
 * while there is nothing else, and as the hands at it do it: with a mouse,
 * wherever the canvas is; under fingers on the whole window, with taps, a
 * double-click being no finger's; and under fingers on a canvas in the page,
 * where a finger scrolls the page and never presses away what was said, how
 * to work on it there comes before what was said, which would otherwise hide
 * it for good once anything had been.
 */
export function statusOf(facts: { readonly told: string; readonly guide: string | null; readonly chosen: string | null; readonly pointed: string | null; readonly fingers: boolean; readonly focused: boolean }, phrases: WorkbenchSaid = workbenchSaid): Status {
  const done = facts.told || facts.chosen || null;
  const inThePage = facts.fingers && !facts.focused;
  const said = facts.guide ?? (done && inThePage ? `${phrases.begin.fingers} ${done}` : done);
  return {
    said: said ?? (!facts.fingers ? phrases.begin.hand : inThePage ? phrases.begin.fingers : phrases.begin.taps),
    resting: said === null,
    pointed: facts.pointed ?? "",
  };
}
