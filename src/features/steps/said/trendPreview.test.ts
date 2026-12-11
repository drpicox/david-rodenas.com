import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import type { Table } from "../../../platform/blueprint/Table";
import { trendPreview } from "./trendPreview";

const years: Table = {
  columns: [
    { name: "year", kind: "number", key: true },
    { name: "days", kind: "number", unit: "days" },
  ],
  rows: [
    { year: 2005, days: 2 },
    { year: 2006, days: 5 },
    { year: 2007, days: null },
    { year: 2008, days: 9 },
    { year: 2009, days: 14 },
  ],
};

/** Where the drawing puts each dot, and the two ends of its line, as numbers. */
function drawn(html: string) {
  const dots = [...html.matchAll(/<circle [^>]*cx="([-\d.]+)" cy="([-\d.]+)"/g)].map((match) => ({ x: Number(match[1]), y: Number(match[2]) }));
  const line = /<line class="fit"[^>]* x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/.exec(html);
  return { dots, line: line && { x1: Number(line[1]), y1: Number(line[2]), x2: Number(line[3]), y2: Number(line[4]) } };
}

describe("a trend's dots and its fitted line, drawn under the step that fits it", () => {
  it("draws a dot for each row that holds both numbers, and leaves out one that holds none", () => {
    const { picture } = trendPreview(years, "year", "days");
    expect(drawn(picture.html).dots).toHaveLength(4);
    expect(picture.html).toContain("days against year, 4 points");
  });

  it("fits the line the trend fits through the same rows: its slope is the trend's own", () => {
    const { fit } = trendPreview(years, "year", "days");
    const trend = aKit.kinds.get("trend")?.run({ table: years, x: "year", y: "days" }, { read: () => "" });
    expect(fit.slope).toBe(trend?.outputs?.["slope"]);
    expect(fit.slope).toBeCloseTo(2.8, 10);
    expect(fit.n).toBe(4);
  });

  it("draws that line through the dots it draws, rising as they rise", () => {
    const { dots, line } = drawn(trendPreview(years, "year", "days").picture.html);
    if (!line) throw new Error("no line was drawn");
    // On the page the dots fall as the days rise, since a drawing counts down from its top: the line drawn falls the same.
    const fitted = (dots.at(-1)?.y ?? 0) - (dots[0]?.y ?? 0);
    expect(Math.sign(line.y2 - line.y1)).toBe(Math.sign(fitted));
    expect(line.x1).toBe(dots[0]?.x);
    expect(line.x2).toBe(dots.at(-1)?.x);
  });

  it("draws no line where it cannot fit one, through a single year", () => {
    const one: Table = { ...years, rows: years.rows.slice(0, 1) };
    expect(drawn(trendPreview(one, "year", "days").picture.html).line).toBeNull();
  });

  it("names each dot by its row, as the board's pictures do: by its keys, or by its place where the table has none", () => {
    expect(trendPreview(years, "year", "days").picture.html).toContain('data-key="dot:2005"');
    const unkeyed: Table = { columns: years.columns.map((column) => ({ ...column, key: false })), rows: years.rows };
    const keys = [...trendPreview(unkeyed, "year", "days").picture.html.matchAll(/data-key="dot:([^"]*)"/g)].map((match) => match[1]);
    expect(keys).toEqual(["1", "2", "3", "4"]);
  });
});
