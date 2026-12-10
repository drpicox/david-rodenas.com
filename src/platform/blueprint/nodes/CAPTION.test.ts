import { describe, expect, it } from "vitest";
import { CAPTION } from "./CAPTION";

const bars = { html: '<svg class="bp-plot"></svg>', caption: "days by year, 3 bars", credits: ["Meteocat."] };

describe("a picture with a reader's words under it", () => {
  it("carries the words its caption was handed, as they were written, without the room around them", () => {
    expect(CAPTION.under(bars, "  Faint: a year not measured whole.\n")).toEqual({ ...bars, words: "Faint: a year not measured whole." });
  });

  it("keeps the lines the words were written on", () => {
    expect(CAPTION.under(bars, "Faint: not measured whole.\nThe line: the whole years.").words).toBe("Faint: not measured whole.\nThe line: the whole years.");
  });

  it("is the picture as it was, where its caption holds no words: none handed, nothing written, or only room", () => {
    expect([CAPTION.under(bars, undefined), CAPTION.under(bars, ""), CAPTION.under(bars, " \n ")]).toEqual([bars, bars, bars]);
  });

  it("says words handed it as something else as words: a figure wired into it", () => {
    expect(CAPTION.under(bars, 5.65).words).toBe("5.65");
  });
});
