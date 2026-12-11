import { describe, expect, it } from "vitest";
import { workbenchSaid } from "../../platform/workbench/said/workbenchSaid";
import { lcarsWords } from "./lcarsWords";

/** What the review of the blueprints' words found: the display said what the canvas does, Trend added, wired from Nights, where its help says modules and conduits, and fed. */
describe("the parts of a blueprint in the display's own words", () => {
  const { edit } = workbenchSaid.in(lcarsWords);

  it("says a step put in by what feeds it, or what it feeds, as the display's help does: fed, along a conduit", () => {
    expect([edit.addedFrom("Trend", "Nights"), edit.addedInto("Nights", "Trend"), edit.wired("Nights", "Bars")]).toEqual(["Trend added, fed from Nights", "Nights added, fed into Trend", "Nights fed into Bars"]);
    expect([edit.unwired(["Bars"]), edit.unwired(["Bars", "Trend"]), edit.rewired(3)]).toEqual(["conduit into Bars taken away", "2 conduits taken away", "3 conduits changed"]);
  });

  it("calls many steps modules, and a dial, and the board it stands on, as the canvas does", () => {
    expect([edit.added(["a", "b", "c", "d"]), edit.takenOut(["a", "b", "c", "d"]), edit.dialled("Station")]).toEqual(["4 modules added", "4 modules taken out", "Station put on the board"]);
  });
});
