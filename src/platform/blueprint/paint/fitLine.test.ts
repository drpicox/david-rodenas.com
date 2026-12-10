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

  it("says how much it changes by its end, over a line that rises to it, under one that falls, never out of the frame", () => {
    expect(fitLine([[60, 200], [540, 100]], "+5.65 days a decade")?.html).toContain('<text class="fit-said" data-key="fit-said" x="540" y="94" text-anchor="end">+5.65 days a decade</text>');
    expect(fitLine([[60, 100], [540, 200]], "−5.65 days a decade")?.html).toContain('x="540" y="216" text-anchor="end">−5.65 days a decade</text>');
    expect(fitLine([[60, 200], [540, TOP]], "+5.65 days a decade")?.html).toContain(`y="${TOP + 10}"`);
    expect(fitLine([[60, 100], [540, BOTTOM]], "−5.65 days a decade")?.html).toContain(`y="${BOTTOM - 6}"`);
  });

  it("draws nothing through fewer than two points in the frame, through which no line can be seen", () => {
    expect([fitLine([], "+5.65 days a decade"), fitLine([[60, 200]], "+5.65 days a decade"), fitLine([[60, BOTTOM + 10], [540, BOTTOM + 5]], "+5.65 days a decade")]).toEqual([null, null, null]);
  });
});
