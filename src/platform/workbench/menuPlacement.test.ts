import { describe, expect, it } from "vitest";
import { menuPlacement } from "./menuPlacement";

describe("where the menu of kinds stands on a canvas", () => {
  it("stands where it was asked for, on a canvas seen whole, with what a kind does beside its list where the canvas is wide enough", () => {
    expect(menuPlacement({ left: 100, top: 60 }, 900, { top: 0, bottom: 600 })).toEqual({ left: 100, top: 60, height: 420, side: true, cramped: false });
    expect([500, 595, 596].map((width) => menuPlacement({ left: 0, top: 60 }, width, { top: 0, bottom: 600 }).side), "beside it only on a canvas wider than such a menu by a margin").toEqual([false, false, true]);
  });

  it("stands whole on the canvas, as far to the left as it must, and opens high enough to have room for most of it", () => {
    expect(menuPlacement({ left: 800, top: 550 }, 900, { top: 0, bottom: 600 })).toEqual({ left: 900 - 580, top: 600 - 280, height: 272, side: true, cramped: false });
    expect(menuPlacement({ left: 300, top: 60 }, 360, { top: 0, bottom: 480 }).left).toBe(360 - 280);
  });

  /**
   * Pere, at 150 %, pressed ＋ Node with the canvas mostly under the window's
   * foot, and the menu opened where most of it ran past the window, under
   * the site's prompt.
   */
  it("stands inside the part of the canvas a reader sees, never past it: under the line held at the top, over the prompt at the foot", () => {
    const seen = { top: 30, bottom: 320 };
    for (const asked of [{ left: 100, top: 0 }, { left: 100, top: 160 }, { left: 100, top: 480 }]) {
      const at = menuPlacement(asked, 900, seen);
      expect([at.top >= seen.top, at.top + at.height <= seen.bottom], `asked at ${asked.top}`).toEqual([true, true]);
    }
  });

  it("says so where the part seen is too short for the room it asks for, so that the canvas is brought into view first, and stands inside it meanwhile", () => {
    const short = menuPlacement({ left: 100, top: 160 }, 900, { top: 40, bottom: 240 });
    expect([short.top, short.top + short.height, short.cramped]).toEqual([46, 232, true]);
    expect(menuPlacement({ left: 100, top: 160 }, 900, { top: 40, bottom: 320 }).cramped).toBe(false);
  });
});
