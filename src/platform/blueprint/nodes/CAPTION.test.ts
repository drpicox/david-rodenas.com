import { describe, expect, it } from "vitest";
import { CAPTION } from "./CAPTION";

const bars = { html: '<svg class="bp-plot"></svg>', caption: "days by year, 3 bars", credits: ["Meteocat."] };

describe("a picture with a reader's words under it", () => {
  it("carries the words its caption was handed, as they were written, without the room around them", () => {
    expect(CAPTION.under(bars, "  Faint: a year not measured whole.\n")).toEqual({ ...bars, words: "Faint: a year not measured whole." });
  });

  /** Written in the text, or in a link, a caption can hold lines; its field holds one, and the board says what the field shows. */
  it("says words written on several lines on one, a space where each line ended, as the field of one line they are written in shows them", () => {
    expect(CAPTION.under(bars, "Faint: not measured whole.\nThe line: the whole years.").words).toBe("Faint: not measured whole. The line: the whole years.");
  });

  it("is the picture as it was, where its caption holds no words: none handed, nothing written, or only room", () => {
    expect([CAPTION.under(bars, undefined), CAPTION.under(bars, ""), CAPTION.under(bars, " \n ")]).toEqual([bars, bars, bars]);
  });
});
