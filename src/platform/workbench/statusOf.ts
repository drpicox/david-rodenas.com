import { workbenchSaid } from "./workbenchSaid";

/** What the line along the top of the canvas shows. */
export interface Status {
  /** On its left: what a hand is in the middle of; or else what was just done, or refused; or else what can be done with what is chosen; or else how to begin. */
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
 * while there is nothing else.
 */
export function statusOf(facts: { readonly told: string; readonly guide: string | null; readonly chosen: string | null; readonly pointed: string | null; readonly fingers: boolean }): Status {
  const said = facts.guide ?? (facts.told || facts.chosen || null);
  return {
    said: said ?? (facts.fingers ? workbenchSaid.begin.fingers : workbenchSaid.begin.hand),
    resting: said === null,
    pointed: facts.pointed ?? "",
  };
}
