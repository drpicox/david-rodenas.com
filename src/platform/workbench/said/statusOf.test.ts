import { describe, expect, it } from "vitest";
import { statusOf } from "./statusOf";
import { workbenchSaid } from "./workbenchSaid";

const NOTHING = { told: "", guide: null, chosen: null, pointed: null, fingers: false, focused: false };

describe("what the line along the top of the canvas says", () => {
  it("is how to begin while nothing has been done, said quieter: with a hand, wherever the canvas is; under fingers on a canvas in the page, to work on it on the whole window, where fingers can; and there, with taps", () => {
    expect(statusOf(NOTHING)).toEqual({ said: workbenchSaid.begin.hand, resting: true, pointed: "" });
    expect(statusOf({ ...NOTHING, focused: true }).said, "a hand on the whole window").toBe(workbenchSaid.begin.hand);
    expect(statusOf({ ...NOTHING, fingers: true }).said).toBe(workbenchSaid.begin.fingers);
    expect(statusOf({ ...NOTHING, fingers: true, focused: true }).said).toBe(workbenchSaid.begin.taps);
  });

  it("is, under fingers on a canvas in the page, how to work on it first, whatever else there is to say after it: a finger there scrolls the page, and never presses away what was said; on the whole window, what was said alone", () => {
    expect(statusOf({ ...NOTHING, fingers: true, told: workbenchSaid.opened("Nights") })).toEqual({ said: `${workbenchSaid.begin.fingers} ${workbenchSaid.opened("Nights")}`, resting: false, pointed: "" });
    expect(statusOf({ ...NOTHING, fingers: true, guide: workbenchSaid.choosing.fingers }).said, "a menu open, with the one way to put it away").toBe(workbenchSaid.choosing.fingers);
    expect(statusOf({ ...NOTHING, fingers: true, focused: true, told: workbenchSaid.opened("Nights") }).said).toBe(workbenchSaid.opened("Nights"));
  });

  it("is what was just done, or refused, instead; what is under the pointer is said apart, beside it, and never takes its place", () => {
    const told = workbenchSaid.notWired("a table cannot go into value, which takes a number");
    expect(statusOf({ ...NOTHING, told })).toEqual({ said: told, resting: false, pointed: "" });
    expect(statusOf({ ...NOTHING, told, pointed: workbenchSaid.node("Bars", "a bar for each row") })).toEqual({ said: told, resting: false, pointed: "Bars: a bar for each row" });
  });

  it("is what a hand is in the middle of, a menu open, over what was done before, which comes back once it is over", () => {
    const told = workbenchSaid.added("Bars", ["Days of a kind"]);
    expect(statusOf({ ...NOTHING, told, guide: workbenchSaid.choosing.hand }).said).toBe(workbenchSaid.choosing.hand);
    expect(statusOf({ ...NOTHING, told, guide: null }).said).toBe(told);
  });

  it("is what can be done with a wire chosen while nothing has been done since it was chosen; whatever is done next is said over it", () => {
    expect(statusOf({ ...NOTHING, chosen: workbenchSaid.wireChosen })).toEqual({ said: workbenchSaid.wireChosen, resting: false, pointed: "" });
    expect(statusOf({ ...NOTHING, chosen: workbenchSaid.wireChosen, told: workbenchSaid.linkCopied }).said).toBe(workbenchSaid.linkCopied);
    expect(statusOf({ ...NOTHING, chosen: workbenchSaid.wireChosen, guide: workbenchSaid.choosing.hand }).said).toBe(workbenchSaid.choosing.hand);
  });
});
