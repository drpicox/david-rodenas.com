// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { workbenchSaid } from "../workbenchSaid";
import { SignLineView } from "./SignLineView";

const nothing = { told: "", guide: null, chosen: null, fingers: false };
const ends = (line: SignLineView) => [...line.element.children].map((end) => [end.textContent, end.getAttribute("title"), end.getAttribute("aria-live")]);

describe("the line along the top of the canvas", () => {
  it("says what was done on its left, read aloud as it changes, and what is under the pointer on its right, not read aloud, each whole in its title", () => {
    const line = new SignLineView();
    line.show({ ...nothing, told: "Bars added, wired from Nights." });
    line.point("Bars: a bar for each row");
    expect(ends(line)).toEqual([
      ["Bars added, wired from Nights.", "Bars added, wired from Nights.", "polite"],
      ["Bars: a bar for each row", "Bars: a bar for each row", null],
    ]);
  });

  it("says how to begin, quieter, while nothing has been done, from the moment it is drawn", () => {
    expect(new SignLineView().element.firstElementChild?.textContent, "before it is told anything").toBe(workbenchSaid.begin.hand);
    const line = new SignLineView();
    line.show(nothing);
    expect([line.element.firstElementChild?.textContent, line.element.firstElementChild?.classList.contains("resting")]).toEqual([workbenchSaid.begin.hand, true]);
    line.show({ ...nothing, told: "Undone: Redo does it again." });
    expect(line.element.firstElementChild?.classList.contains("resting")).toBe(false);
  });

  it("keeps what is under the pointer while what was done changes, and lets it go once the pointer has", () => {
    const line = new SignLineView();
    line.point("Place turns place of Nights. It is lit on the canvas.");
    line.show({ ...nothing, told: "Nights added." });
    expect(line.element.lastElementChild?.textContent).toBe("Place turns place of Nights. It is lit on the canvas.");
    line.point(null);
    expect([line.element.firstElementChild?.textContent, line.element.lastElementChild?.textContent]).toEqual(["Nights added.", ""]);
  });
});
