import { describe, expect, it } from "vitest";
import { linePlot } from "./linePlot";
import { PLOT } from "./PLOT";

describe("lines over a common x", () => {
  const html = linePlot({
    series: [
      { name: "Eixample", points: [[2000, 60], [2001, 58], [2002, 55], [2005, 50], [2006, 49]] },
      { name: "Montseny", points: [[2000, 6], [2001, 5]] },
    ],
    x: "year",
    y: "NO2",
    unit: "µg/m³",
  }).html;

  it("draws a line a series, each in a colour of its own, keyed by its name", () => {
    expect(html.match(/<g class="series bp-s\d" data-key="line:[^"]+">/g)).toEqual(['<g class="series bp-s0" data-key="line:Eixample">', '<g class="series bp-s1" data-key="line:Montseny">']);
  });

  it("breaks a line where years are missing, instead of drawing across them", () => {
    const d = /data-key="line:Eixample"><path class="line" d="([^"]+)"/.exec(html)?.[1] ?? "";
    expect(d.match(/M/g)?.length).toBe(2);
  });

  it("names the lines along the top, and says each point when pointed at", () => {
    expect(html).toMatch(/class="entry bp-s1".*>Montseny</);
    expect(html).toContain('viewBox="0 0 560 322"');
    expect(html).toContain("<title>Eixample, 2005: 50 µg/m³</title>");
  });
});

describe("a straight line over the lines", () => {
  const html = linePlot({ series: [{ name: "tn", points: [[2000, 20], [2001, 21], [2002, 23]] }], x: "year", y: "tn", unit: "°C", line: { from: [2000, 20.1], to: [2002, 22.6], said: "+12.5 °C a decade" } }).html;

  it("runs straight from the first x it was fitted through to the last, on the lines' own scales, and says beside it how much it changes", () => {
    const [x1, y1, x2, y2] = (/<path class="fit" data-key="fit" d="M(-?[\d.]+) (-?[\d.]+) L(-?[\d.]+) (-?[\d.]+)"/.exec(html) ?? []).slice(1).map(Number);
    const dots = [...html.matchAll(/<circle class="dot" cx="([^"]+)"/g)].map((match) => Number(match[1]));
    expect([x1, x2]).toEqual([dots[0], dots[2]]);
    expect(y2).toBeLessThan(y1!);
    expect(html).toMatch(/<text class="fit-said"[^>]*>\+12.5 °C a decade<\/text>/);
  });
});

describe("a straight line over the lines that ends beyond them", () => {
  const html = linePlot({ series: [{ name: "tn", points: [[2000, 20], [2001, 21], [2002, 23]] }], x: "year", y: "tn", line: { from: [2000, 20], to: [2002, 30], said: "+50 a decade" } }).html;

  it("is held whole by the frame, which takes in both its ends, rather than cut where it leaves the lines behind", () => {
    const [, , x2] = (/<path class="fit" data-key="fit" d="M(-?[\d.]+) (-?[\d.]+) L(-?[\d.]+) (-?[\d.]+)"/.exec(html) ?? []).slice(1).map(Number);
    const dots = [...html.matchAll(/<circle class="dot" cx="([^"]+)"/g)].map((match) => Number(match[1]));
    expect(x2, "it ends at the last x it was fitted through").toBe(dots[2]);
    expect(Math.max(...[...html.matchAll(/class="tick y"[^>]*>([^<]+)</g)].map((match) => Number(match[1])))).toBeGreaterThanOrEqual(30);
  });
});

describe("the words of a straight line over the lines", () => {
  const html = linePlot({ series: [{ name: "tn", points: [[2000, 30], [2001, 21], [2002, 22], [2003, 26]] }], x: "year", y: "tn", line: { from: [2000, 23], to: [2003, 24], said: "+3.3 a decade" } }).html;

  it("stand over the points under them, rather than across them", () => {
    const words = Number(/<text class="fit-said"[^>]* y="([^"]+)"/.exec(html)?.[1]);
    const last = Number([...html.matchAll(/<circle class="dot" cx="[^"]+" cy="([^"]+)"/g)].at(-1)?.[1]);
    expect(words).toBeLessThan(last);
  });
});

describe("a picture with a straight line over its lines", () => {
  /** The mean nights of a season ran to 23.97 °C, drawn at the very top of an axis to 24, and the words of the line stood across the points under them. */
  it("keeps a line of its words free over the highest point, and stands them there", () => {
    const html = linePlot({ series: [{ name: "tn", points: [[2000, 20], [2001, 21], [2002, 22], [2003, 30]] }], x: "year", y: "tn", line: { from: [2000, 20], to: [2003, 24], said: "+13.3 a decade" } }).html;
    const highest = Math.min(...[...html.matchAll(/<circle class="dot" cx="[^"]+" cy="([^"]+)"/g)].map((match) => Number(match[1])));
    expect(highest - PLOT.pad.top).toBeGreaterThanOrEqual(PLOT.said.away + PLOT.said.line);
    expect(Number(/<text class="fit-said"[^>]* y="([^"]+)"/.exec(html)?.[1])).toBeLessThan(highest);
  });

  it("does not, without one", () => {
    const html = linePlot({ series: [{ name: "tn", points: [[2000, 20], [2001, 21], [2002, 22], [2003, 30]] }], x: "year", y: "tn" }).html;
    expect(Math.min(...[...html.matchAll(/<circle class="dot" cx="[^"]+" cy="([^"]+)"/g)].map((match) => Number(match[1])))).toBe(PLOT.pad.top);
  });
});
