import { describe, expect, it } from "vitest";
import { statusOf } from "./statusOf";
import { workbenchSaid } from "./workbenchSaid";

const NOTHING = { told: "", guide: null, chosen: null, pointed: null, fingers: false };

describe("what the line along the top of the canvas says", () => {
  it("is how to begin while nothing has been done, said quieter: with a hand, or, under fingers on a canvas in the page, to open it full screen", () => {
    expect(statusOf(NOTHING)).toEqual({ said: workbenchSaid.begin.hand, resting: true, pointed: "" });
    expect(statusOf({ ...NOTHING, fingers: true }).said).toBe(workbenchSaid.begin.fingers);
  });

  it("is, under fingers on a canvas in the page, how to open it full screen first, whatever else there is to say after it: a finger there scrolls the page, and never presses away what was said", () => {
    expect(statusOf({ ...NOTHING, fingers: true, told: workbenchSaid.opened("Nights") })).toEqual({ said: `${workbenchSaid.begin.fingers} ${workbenchSaid.opened("Nights")}`, resting: false, pointed: "" });
    expect(statusOf({ ...NOTHING, fingers: true, guide: workbenchSaid.choosing }).said, "a menu open, with the one way to put it away").toBe(workbenchSaid.choosing);
  });

  it("is what was just done, or refused, instead; what is under the pointer is said apart, beside it, and never takes its place", () => {
    const told = workbenchSaid.notWired("a table cannot go into value, which takes a number");
    expect(statusOf({ ...NOTHING, told })).toEqual({ said: told, resting: false, pointed: "" });
    expect(statusOf({ ...NOTHING, told, pointed: workbenchSaid.node("Bars", "a bar for each row") })).toEqual({ said: told, resting: false, pointed: "Bars: a bar for each row" });
  });

  it("is what a hand is in the middle of, a menu open, over what was done before, which comes back once it is over", () => {
    const told = workbenchSaid.added("Bars", ["Days of a kind"]);
    expect(statusOf({ ...NOTHING, told, guide: workbenchSaid.choosing }).said).toBe(workbenchSaid.choosing);
    expect(statusOf({ ...NOTHING, told, guide: null }).said).toBe(told);
  });

  it("is what can be done with a wire chosen while nothing has been done since it was chosen; whatever is done next is said over it", () => {
    expect(statusOf({ ...NOTHING, chosen: workbenchSaid.wireChosen })).toEqual({ said: workbenchSaid.wireChosen, resting: false, pointed: "" });
    expect(statusOf({ ...NOTHING, chosen: workbenchSaid.wireChosen, told: workbenchSaid.linkCopied }).said).toBe(workbenchSaid.linkCopied);
    expect(statusOf({ ...NOTHING, chosen: workbenchSaid.wireChosen, guide: workbenchSaid.choosing }).said).toBe(workbenchSaid.choosing);
  });
});
