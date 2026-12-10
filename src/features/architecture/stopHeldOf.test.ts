import { describe, expect, it } from "vitest";
import { stopHeldOf } from "./stopHeldOf";

// What a turn leaves uncommitted, by the tree it would make, in the prompt the turn answers.
const PROMPT = "prompt-1";
const red = (tree: string, prompt = PROMPT) => ({ prompt, tree, red: true });
const green = (tree: string, prompt = PROMPT) => ({ prompt, tree, red: false });

/** Each stop in turn, from nothing held: whether it was held. */
function heldAt(stops: readonly { prompt: string; tree: string; red: boolean }[]): boolean[] {
  let before: unknown;
  return stops.map((stop) => {
    const { hold, held } = stopHeldOf(before, stop);
    before = held ?? undefined;
    return hold;
  });
}

describe("whether the end of a turn is held", () => {
  it("lets a turn end when what it leaves uncommitted is green, and forgets the reds it held", () => {
    expect(stopHeldOf(undefined, green("a"))).toEqual({ hold: false, held: null });
    expect(heldAt([red("a"), green("b"), red("a"), red("a")])).toEqual([true, false, true, true]);
  });

  it("holds a turn that leaves red behind, and holds the same red a second time, though the agent was already sent back once", () => {
    expect(heldAt([red("a"), red("a")])).toEqual([true, true]);
  });

  it("lets the same red through the third time: a red the agent cannot mend is for the person to see", () => {
    expect(heldAt([red("a"), red("a"), red("a")])).toEqual([true, true, false]);
    const twice = stopHeldOf(stopHeldOf(stopHeldOf(undefined, red("a")).held, red("a")).held, red("a"));
    expect(twice.because).toBe("the same red held twice");
  });

  it("holds a red the agent changed afresh, but one prompt's turn at most three times, so that holding it can never loop", () => {
    expect(heldAt([red("a"), red("b"), red("c"), red("d"), red("e")])).toEqual([true, true, true, false, false]);
    const thrice = [red("a"), red("b"), red("c")].reduce<unknown>((before, stop) => stopHeldOf(before, stop).held, undefined);
    expect(stopHeldOf(thrice, red("d")).because).toBe("the prompt held three times");
  });

  it("says why only when it lets a red through", () => {
    expect(stopHeldOf(undefined, red("a")).because).toBeUndefined();
    expect(stopHeldOf(undefined, green("a")).because).toBeUndefined();
  });

  it("holds the turn of a new prompt again, but never for a red already held twice", () => {
    expect(heldAt([red("a"), red("b"), red("c"), red("d"), red("d", "prompt-2")])).toEqual([true, true, true, false, true]);
    expect(heldAt([red("a"), red("a"), red("a", "prompt-2"), red("b", "prompt-2")])).toEqual([true, true, false, true]);
  });

  it("takes what it cannot read for nothing held", () => {
    expect(stopHeldOf("a 2", red("a")).hold).toBe(true);
    expect(stopHeldOf({ prompt: PROMPT, holds: "many", tree: "a", times: 2 }, red("a")).hold).toBe(true);
  });
});
