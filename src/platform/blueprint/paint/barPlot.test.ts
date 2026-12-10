import { describe, expect, it } from "vitest";
import { barPlot } from "./barPlot";
import { PLOT } from "./PLOT";

const bars = barPlot({ categories: ["2023", "2024", "2025"], values: [10, null, 30], faded: [false, false, true], x: "year", y: "torrid nights", unit: "nights" }).html;
const rects = [...bars.matchAll(/<rect class="([^"]+)" data-key="([^"]+)" x="[^"]+" y="([^"]+)" width="[^"]+" height="([^"]+)"/g)];

describe("bars, one a category", () => {
  it("draws a bar for each value, and a gap, not a zero, where nothing was measured", () => {
    expect(rects.map((match) => match[2])).toEqual(["bar:2023", "bar:2025"]);
  });

  it("stands every bar on zero, as tall as its value", () => {
    const [low, high] = rects.map((match) => Number(match[4]));
    expect(high! / low!).toBeCloseTo(3, 1);
    const bottoms = rects.map((match) => Number(match[3]) + Number(match[4]));
    expect(bottoms[0]).toBeCloseTo(bottoms[1]!, 5);
  });

  it("raises its axis as high as the tallest bar, which stands inside the frame", () => {
    const tops = rects.map((match) => Number(match[3]));
    expect(Math.min(...tops)).toBeGreaterThanOrEqual(PLOT.pad.top);
    expect(Math.min(...tops)).toBeLessThan(PLOT.pad.top + (PLOT.height - PLOT.pad.top - PLOT.pad.bottom) / 2);
  });

  it("draws faint what it was told to, and says each value when pointed at", () => {
    expect(rects.map((match) => match[1])).toEqual(["bar", "bar faded"]);
    expect(bars).toContain("<title>2025: 30 nights</title>");
  });

  it("is said in words, and its axes are named with the unit", () => {
    expect(bars).toContain('aria-label="torrid nights by year"');
    expect(bars).toMatch(/>torrid nights \(nights\)</);
  });
});

describe("a straight line over the bars", () => {
  const fitted = barPlot({ categories: ["2023", "2024", "2025"], values: [10, 20, 33], x: "year", y: "nights", line: { at: [null, 21, 31], said: "+100 nights a decade" } }).html;
  const centres = [...fitted.matchAll(/<rect class="bar" data-key="[^"]+" x="([^"]+)" y="[^"]+" width="([^"]+)"/g)].map((match) => Number(match[1]) + Number(match[2]) / 2);
  const points = [...(/<path class="fit" data-key="fit" d="([^"]+)"/.exec(fitted)?.[1] ?? "").matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((match) => [Number(match[1]), Number(match[2])] as const);

  it("runs through the middle of each bar it was fitted through, and no further", () => {
    expect(points.map(([x]) => x)).toEqual([centres[1], centres[2]].map((x) => Math.round(x! * 10) / 10));
  });

  it("rises where it rises, on the bars' own scale", () => {
    const [[, y2024], [, y2025]] = points as [readonly [number, number], readonly [number, number]];
    expect(y2025).toBeLessThan(y2024);
  });

  it("says beside it how much it changes, and nothing is drawn where none is given", () => {
    expect(fitted).toMatch(/<text class="fit-said"[^>]*>\+100 nights a decade<\/text>/);
    expect(bars).not.toContain('class="fit');
  });
});

/** Over the first example's bars, its words stood across the two tallest of the last years. */
describe("the words of a straight line over the bars", () => {
  const fitted = barPlot({ categories: ["2020", "2021", "2022", "2023", "2024", "2025"], values: [1, 1, 1, 14, 6, 9], x: "year", y: "days", line: { at: [4, 5, 6, 7, 8, 9], said: "+5.65 days a decade" } }).html;

  it("stand over the bars under them, rather than across them", () => {
    const words = Number(/<text class="fit-said"[^>]* y="([^"]+)"/.exec(fitted)?.[1]);
    expect(words).toBeLessThan(Number(/<rect class="bar" data-key="bar:2023" x="[^"]+" y="([^"]+)"/.exec(fitted)?.[1]));
  });
});

describe("bars far from zero", () => {
  it("still stand on it, or they would lie about the size of what they show", () => {
    const html = barPlot({ categories: ["2023", "2024", "2025"], values: [20, 22, 24], x: "year", y: "days" }).html;
    expect(/<text class="tick y"[^>]*>([^<]+)<\/text>/.exec(html)?.[1]).toBe("0");
    const tallest = Number(/<rect class="bar" data-key="bar:2025" x="[^"]+" y="[^"]+" width="[^"]+" height="([^"]+)"/.exec(html)?.[1]);
    const lowest = Number(/<rect class="bar" data-key="bar:2023" x="[^"]+" y="[^"]+" width="[^"]+" height="([^"]+)"/.exec(html)?.[1]);
    expect(lowest / tallest).toBeCloseTo(20 / 24, 2);
  });
});

describe("a picture with a straight line over its bars", () => {
  /** The tallest bar at a round number was drawn at the very top of the frame, leaving the line's words nowhere to stand but across it. */
  it("keeps a line of its words free over the tallest of them", () => {
    const fitted = barPlot({ categories: ["2022", "2023", "2024", "2025"], values: [1, 2, 3, 10], x: "year", y: "days", line: { at: [1, 2, 3, 4], said: "+30 days a decade" } }).html;
    const tallest = Number(/<rect class="bar" data-key="bar:2025" x="[^"]+" y="([^"]+)"/.exec(fitted)?.[1]);
    expect(tallest - PLOT.pad.top).toBeGreaterThanOrEqual(PLOT.said.away + PLOT.said.line);
    expect(Number(/<text class="fit-said"[^>]* y="([^"]+)"/.exec(fitted)?.[1])).toBeLessThan(tallest);
  });

  it("does not, without one", () => {
    const plain = barPlot({ categories: ["2022", "2023", "2024", "2025"], values: [1, 2, 3, 10], x: "year", y: "days" }).html;
    expect(Number(/<rect class="bar" data-key="bar:2025" x="[^"]+" y="([^"]+)"/.exec(plain)?.[1])).toBe(PLOT.pad.top);
  });
});

describe("a straight line that rises above the bars", () => {
  const fitted = barPlot({ categories: ["2024", "2025"], values: [10, 20], x: "year", y: "days", line: { at: [15, 40], said: "+250 days a decade" } }).html;

  it("raises the axis to hold it, so that it is drawn whole, to the middle of the last bar it was fitted through", () => {
    const ticks = [...fitted.matchAll(/class="tick y"[^>]*>([^<]+)</g)].map((match) => Number(match[1]));
    expect(Math.max(...ticks)).toBeGreaterThanOrEqual(40);
    const [x, y, width] = (/<rect class="bar" data-key="bar:2025" x="([^"]+)" y="([^"]+)" width="([^"]+)"/.exec(fitted) ?? []).slice(1).map(Number);
    const end = (/<path class="fit" data-key="fit" d="[^"]* L(-?[\d.]+) (-?[\d.]+)"/.exec(fitted) ?? []).slice(1).map(Number);
    expect(Math.abs((end[0] ?? 0) - ((x ?? 0) + (width ?? 0) / 2))).toBeLessThan(0.2);
    expect(end[1], "above the bar").toBeLessThan(y ?? 0);
    expect(end[1], "inside the frame").toBeGreaterThanOrEqual(PLOT.pad.top);
  });
});

describe("a straight line that falls below the bars' floor", () => {
  const fitted = barPlot({ categories: ["2006", "2015", "2025"], values: [0, 2, 16], x: "year", y: "days", line: { at: [-1.5, 3.8, 9.2], said: "+5.65 days a decade" } }).html;

  it("leaves the axis standing on zero, as the bars do, and stops where it meets it", () => {
    expect([...fitted.matchAll(/class="tick y"[^>]*>([^<]+)</g)].map((match) => match[1])[0]).toBe("0");
    const [x0, y0] = (/<path class="fit" data-key="fit" d="M(-?[\d.]+) (-?[\d.]+)/.exec(fitted) ?? []).slice(1).map(Number);
    const base = Number(/class="axis" x1="[^"]+" x2="[^"]+" y1="([^"]+)"/.exec(fitted)?.[1]);
    expect(y0).toBe(base);
    expect(x0).toBeGreaterThan(Number(/<rect class="bar" data-key="bar:2006" x="([^"]+)"/.exec(fitted)?.[1]));
  });
});
