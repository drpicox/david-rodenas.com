/** What is remembered of the turns held: the prompt they answered and how many times it was held, and the red last held and how many times. */
export interface Held {
  readonly prompt: string;
  readonly holds: number;
  /** The tree what the turn left uncommitted would make, which is what was red. */
  readonly tree: string;
  readonly times: number;
}

/** The most times the same red is held: a red the agent cannot mend is for the person to see. */
const SAME_RED = 2;
/** The most times the turn of one prompt is held, whatever is red: so that holding it can never loop. */
const ONE_PROMPT = 3;

/** What was remembered, if it can be read as that; else nothing. */
function heldOf(before: unknown): Held | null {
  if (typeof before !== "object" || before === null) return null;
  const { prompt, holds, tree, times } = before as Record<string, unknown>;
  return typeof prompt === "string" && typeof tree === "string" && Number.isInteger(holds) && Number.isInteger(times) ? { prompt, holds: holds as number, tree, times: times as number } : null;
}

/**
 * Whether the end of a turn is held, and what is remembered after. A turn
 * that leaves green work uncommitted ends, and what was held is forgotten. A
 * turn that leaves red is held, and held again when the agent stops with the
 * same red, though it was sent back once already — Claude Code says so, and
 * that is no reason to let it go — but not a third time; and the turn of one
 * prompt is held three times at most, however the red changes. A new prompt
 * may be held again, though never for a red already held twice. A red let
 * through says because of which, for the person to be told.
 */
export function stopHeldOf(
  before: unknown,
  now: { readonly prompt: string; readonly tree: string; readonly red: boolean },
): { readonly hold: boolean; readonly held: Held | null; readonly because?: "the same red held twice" | "the prompt held three times" } {
  if (!now.red) return { hold: false, held: null };
  const remembered = heldOf(before);
  const holds = remembered?.prompt === now.prompt ? remembered.holds : 0;
  const times = remembered?.tree === now.tree ? remembered.times : 0;
  if (times >= SAME_RED) return { hold: false, held: remembered, because: "the same red held twice" };
  if (holds >= ONE_PROMPT) return { hold: false, held: remembered, because: "the prompt held three times" };
  return { hold: true, held: { prompt: now.prompt, holds: holds + 1, tree: now.tree, times: times + 1 } };
}
