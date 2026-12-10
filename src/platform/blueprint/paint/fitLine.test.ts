import { describe, expect, it } from "vitest";
import { fitLine } from "./fitLine";
import { PLOT } from "./PLOT";

const [TOP, BOTTOM] = [PLOT.pad.top, PLOT.height - PLOT.pad.bottom];

describe("a straight line drawn over a picture", () => {
  it("runs through the points it was fitted through, in order, keyed, so that a line that moves is the same line moving", () => {
    expect(fitLine([[60, 200], [300, 150], [540, 100]], "+5.65 days a decade")?.html).toContain('<path class="fit" data-key="fit" d="M60 200 L300 150 L540 100"></path>');
  });

  it("stops at the edge of the frame where it runs out of it, rather than stretching the picture to hold it", () => {
    expect(fitLine([[60, BOTTOM + 20], [300, BOTTOM - 20], [540, BOTTOM - 60]], "+5.65 days a decade")?.html).toContain(`d="M180 ${BOTTOM} L300 ${BOTTOM - 20} L540 ${BOTTOM - 60}"`);
    expect(fitLine([[60, TOP + 40], [540, TOP - 40]], "+5.65 days a decade")?.html).toContain(`d="M60 ${TOP + 40} L300 ${TOP}"`);
  });

  it("says how much it changes by its end, just over a line that rises to it, never out of the frame", () => {
    expect(fitLine([[60, 200], [540, 100]], "+5.65 days a decade")?.html).toContain('<text class="fit-said" data-key="fit-said" x="540" y="94" text-anchor="end">+5.65 days a decade</text>');
    expect(fitLine([[60, 200], [540, TOP]], "+5.65 days a decade")?.html).toContain(`y="${TOP + 10}"`);
  });

  /** Over the first example's bars its words stood across the two tallest of the last years, readable only for the paper drawn round them. */
  it("says it over whatever is drawn under its words, as near the line as that leaves room, at the size a phone draws them", () => {
    const words = (html: string | undefined) => Number(/<text class="fit-said"[^>]* y="([^"]+)"/.exec(html ?? "")?.[1]);
    const rising: [number, number][] = [[60, 200], [540, 100]];
    expect(words(fitLine(rising, "+5.65 days a decade", [{ left: 520, right: 530, top: 60 }])?.html), "a bar taller than its end, under its last word").toBe(54);
    expect(words(fitLine(rising, "+5.65 days a decade", [{ left: 380, right: 390, top: 40 }])?.html), "a bar under its first word, drawn as big as a phone draws it").toBe(34);
    expect(words(fitLine(rising, "+5.65 days a decade", [{ left: 300, right: 320, top: 20 }, { left: 550, right: 560, top: 20 }])?.html), "bars beside its words, not under them").toBe(94);
    expect(words(fitLine(rising, "+5.65 days a decade", [{ left: 500, right: 540, top: TOP }])?.html), "never out of the frame").toBe(TOP + 10);
    expect(words(fitLine([[480, 200], [540, 190]], "+5.65 days a decade", [{ left: 400, right: 410, top: 100 }])?.html), "a bar under its words where they are wider than the line").toBe(94);
  });

  it("says it, over a line that falls to its end, over the line where its words begin, clear of it", () => {
    const falling = fitLine([[60, 100], [540, 200]], "−5.65 days a decade")?.html ?? "";
    const y = Number(/<text class="fit-said"[^>]* y="([^"]+)"/.exec(falling)?.[1]);
    expect(/<text class="fit-said"[^>]* x="([^"]+)"/.exec(falling)?.[1]).toBe("540");
    // Where the words begin, as wide as a phone draws them, the line stands higher than at its end.
    const begin = 540 - "−5.65 days a decade".length * 9;
    expect(y).toBeLessThan(100 + ((200 - 100) * (begin - 60)) / 480);
  });

  it("draws nothing through fewer than two points in the frame, through which no line can be seen", () => {
    expect([fitLine([], "+5.65 days a decade"), fitLine([[60, 200]], "+5.65 days a decade"), fitLine([[60, BOTTOM + 10], [540, BOTTOM + 5]], "+5.65 days a decade")]).toEqual([null, null, null]);
  });
});
