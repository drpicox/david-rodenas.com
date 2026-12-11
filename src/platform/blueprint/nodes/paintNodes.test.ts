import { describe, expect, it } from "vitest";
import type { NodeKind, Painting } from "../NodeKind";
import type { StraightLine } from "../StraightLine";
import type { Table } from "../Table";
import { barsNode } from "./barsNode";
import { cellLabel } from "./cellLabel";
import { heatmapNode } from "./heatmapNode";
import { linesNode } from "./linesNode";
import { readoutNode } from "./readoutNode";
import { scatterNode } from "./scatterNode";
import { showTableNode } from "./showTableNode";

const painted = (kind: NodeKind, inputs: Record<string, unknown>) => kind.run(inputs, { read: () => "" });
const painting = (kind: NodeKind, inputs: Record<string, unknown>) => painted(kind, inputs).painting as Painting;

const years: Table = {
  columns: [
    { name: "station", kind: "text", key: true },
    { name: "year", kind: "number", key: true },
    { name: "days", kind: "number", unit: "nights" },
    { name: "whole", kind: "text" },
  ],
  rows: [
    { station: "WU", year: 2024, days: 30, whole: "yes" },
    { station: "WU", year: 2025, days: 40, whole: "yes" },
    { station: "WU", year: 2026, days: 33, whole: "no" },
    { station: "X4", year: 2024, days: 50, whole: "yes" },
    { station: "X4", year: 2025, days: null, whole: "yes" },
  ],
  credits: [{ said: "Meteocat.", refreshed: "2026-10-02" }],
};

describe("a category, named along an axis", () => {
  it("is a year as a year, a fraction short, and nothing as a dash", () => {
    expect([cellLabel(2024), cellLabel(0.123456), cellLabel("Girona"), cellLabel(null)]).toEqual(["2024", "0.123", "Girona", "—"]);
  });
});

describe("bars", () => {
  it("draw a bar a row, faint where the column asked for says no, and say whose numbers they are", () => {
    const { html, caption, credits } = painting(barsNode, { table: { ...years, rows: years.rows.slice(0, 3) }, x: "year", y: "days", faded: "whole" });
    expect(html.match(/class="bar( faded)?"/g)).toEqual(['class="bar"', 'class="bar"', 'class="bar faded"']);
    expect(caption).toBe("days by year, 3 bars");
    expect(credits).toEqual(["Meteocat. Brought up to date 2026-10-02."]);
  });

  it("refuse more bars than can be seen", () => {
    const many: Table = { ...years, rows: Array.from({ length: 300 }, (_, at) => ({ station: "WU", year: at, days: at, whole: "yes" })) };
    expect(() => painted(barsNode, { table: many, x: "year" })).toThrow("300 rows would be 300 bars: group them, or keep the top ones, first");
  });

  it("choose their columns when left to them, and say which they chose", () => {
    const one: Table = { ...years, columns: years.columns.filter((column) => column.name !== "station"), rows: years.rows.slice(0, 3).map(({ station: _, ...row }) => row) };
    expect(painted(barsNode, { table: one }).settled).toEqual({ x: "year", y: "days" });
    const stations: Table = { ...years, rows: years.rows.filter((row) => row["year"] === 2024) };
    expect(painted(barsNode, { table: stations }).settled, "what was measured, though the year that says which row a row is comes before it").toEqual({ x: "station", y: "days" });
  });

  /** Every station's years, side by side, stood on one another in one row of bars: no reader could tell one station's from another's. */
  it("refuse a table where an x comes more than once, saying what tells the rows apart, to choose one of", () => {
    expect(() => painted(barsNode, { table: years, x: "year", y: "days" })).toThrow(/^each year comes more than once: choose one station$/);
    const pasted: Table = { columns: [{ name: "year", kind: "number" }, { name: "days", kind: "number" }], rows: [{ year: 2024, days: 1 }, { year: 2024, days: 2 }] };
    expect(() => painted(barsNode, { table: pasted }), "where nothing tells them apart").toThrow(/^each year comes more than once: group the rows by year first$/);
  });
});

describe("a straight line a trend fitted, over a picture", () => {
  const line: StraightLine = { x: "year", y: "days", unit: "nights", slope: 10, intercept: -20210, from: 2024, to: 2025 };
  const three = { ...years, rows: years.rows.slice(0, 3) };

  it("is drawn over the bars of the same columns, where it was fitted, with how much it changes each decade beside it, in what the bars count", () => {
    const { html, caption } = painting(barsNode, { table: three, x: "year", y: "days", line });
    expect(html.match(/<path class="fit"/g)).toHaveLength(1);
    expect(html).toContain(">+100 nights a decade</text>");
    expect(caption).toBe("days by year, 3 bars, and the straight line fitted from 2024 to 2025, +100 nights a decade");
  });

  it("says what the bars count by the name of their column, where it has no unit", () => {
    const counted: Table = { ...three, columns: three.columns.map((column) => (column.name === "days" ? { name: "days", kind: "number" as const } : column)) };
    expect(painting(barsNode, { table: counted, x: "year", y: "days", line: { ...line, unit: undefined } }).html).toContain(">+100 days a decade</text>");
  });

  it("is drawn over lines of the same columns too, a line for each station or one", () => {
    const { html, caption } = painting(linesNode, { table: three, x: "year", y: "days", line });
    expect(html.match(/<path class="fit"/g)).toHaveLength(1);
    expect(caption).toBe("days along year, and the straight line fitted from 2024 to 2025, +100 nights a decade");
  });

  it("is refused along another column, or of another, where it would be drawn where it does not belong", () => {
    expect(() => painted(barsNode, { table: three, x: "year", y: "days", line: { ...line, x: "month" } })).toThrow(/^fitted line: it runs along month, and the bars along year$/);
    expect(() => painted(barsNode, { table: three, x: "year", y: "days", line: { ...line, y: "rain" } })).toThrow(/^fitted line: it is of rain, and the bars of days$/);
    expect(() => painted(linesNode, { table: three, x: "year", y: "days", line: { ...line, y: "rain" } })).toThrow(/^fitted line: it is of rain, and the lines of days$/);
  });
});

/**
 * The line of the trend above stands at 30 in 2024 and 40 in 2025, as tall
 * as the bars of those years, and would stand at 50 in 2026, a year it was
 * not fitted through, where the bars draw 33: so where it is drawn can be
 * read off the bars, and off the dots of a line of the same table.
 */
describe("where a straight line is drawn over a picture", () => {
  const line: StraightLine = { x: "year", y: "days", unit: "nights", slope: 10, intercept: -20210, from: 2024, to: 2025 };
  const three = { ...years, rows: years.rows.slice(0, 3) };
  const fitOf = (html: string) => [...(/<path class="fit" data-key="fit" d="([^"]+)"/.exec(html)?.[1] ?? "").matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((match) => [Number(match[1]), Number(match[2])] as const);
  /** The middle of a bar's top: where a line through its value crosses it. */
  const topOf = (html: string, year: number) => {
    const [x, y, width] = (new RegExp(`<rect class="bar[^"]*" data-key="bar:${year}" x="([^"]+)" y="([^"]+)" width="([^"]+)"`).exec(html) ?? []).slice(1).map(Number);
    return [(x ?? 0) + (width ?? 0) / 2, y ?? 0] as const;
  };
  const near = (points: readonly (readonly [number, number])[], expected: readonly (readonly [number, number])[]) => {
    expect(points).toHaveLength(expected.length);
    points.forEach(([x, y], at) => {
      expect(Math.abs(x - (expected[at]?.[0] ?? Number.NaN)), `x of point ${at}`).toBeLessThan(0.2);
      expect(Math.abs(y - (expected[at]?.[1] ?? Number.NaN)), `y of point ${at}`).toBeLessThan(0.2);
    });
  };

  it("runs over bars through the top of each bar it was fitted through, from the first to the last, and over none of the rest", () => {
    const { html } = painting(barsNode, { table: three, x: "year", y: "days", line });
    near(fitOf(html), [topOf(html, 2024), topOf(html, 2025)]);
  });

  it("runs over lines straight from where it stands at the first x it was fitted through to where it stands at the last, rising as it rises", () => {
    const { html } = painting(linesNode, { table: three, x: "year", y: "days", line });
    const dots = [...html.matchAll(/<circle class="dot" cx="([^"]+)" cy="([^"]+)"/g)].map((match) => [Number(match[1]), Number(match[2])] as const);
    near(fitOf(html), [dots[0] ?? [0, 0], dots[1] ?? [0, 0]]);
    expect(dots[1]?.[1], "2025 drawn higher than 2024").toBeLessThan(dots[0]?.[1] ?? 0);
  });

  it("runs over bars in falling order of what it runs along too, straight, from the first bar it was fitted through to the last", () => {
    const { html } = painting(barsNode, { table: { ...three, rows: [...three.rows].reverse() }, x: "year", y: "days", line });
    near(fitOf(html), [topOf(html, 2025), topOf(html, 2024)]);
  });

  /** Every bar stands a band from the next, whatever lies between them: over bars in another order the line zigzagged, and over a year missing it bent, as a straight line never does. */
  it("is not drawn over bars out of order of what it runs along, nor over bars with one missing between them, and the caption says where it is drawn", () => {
    const byDays = { ...three, rows: [...three.rows].sort((a, b) => Number(b["days"]) - Number(a["days"])) };
    const sorted = painting(barsNode, { table: byDays, x: "year", y: "days", line });
    expect(sorted.html).not.toContain('class="fit');
    expect(sorted.caption).toBe("days by year, 3 bars; the straight line fitted from 2024 to 2025 is drawn only over bars in order of year, none missing between them");
    const gap = { ...three, rows: [2024, 2026, 2027].map((year) => ({ station: "WU", year, days: 10 * year - 20210, whole: "yes" })) };
    const missing = painting(barsNode, { table: gap, x: "year", y: "days", line: { ...line, to: 2027 } });
    expect(missing.html).not.toContain('class="fit');
    expect(missing.caption).toBe("days by year, 3 bars; the straight line fitted from 2024 to 2027 is drawn only over bars in order of year, none missing between them");
  });

  it("is not said to be drawn over bars of which it stands over fewer than two, where no line can be seen", () => {
    const before = painting(barsNode, { table: three, x: "year", y: "days", line: { ...line, from: 2010, to: 2020 } });
    expect(before.html).not.toContain('class="fit');
    expect(before.caption).toBe("days by year, 3 bars; the straight line fitted from 2010 to 2020 stands over too few of them to be drawn");
    expect(painting(barsNode, { table: three, x: "year", y: "days", line: { ...line, from: 2020, to: 2024 } }).caption).toBe("days by year, 3 bars; the straight line fitted from 2020 to 2024 stands over too few of them to be drawn");
  });
});

describe("lines", () => {
  it("draw a line for each value of the column they are split by", () => {
    const { html, caption } = painting(linesNode, { table: years, x: "year", y: "days", split: "station" });
    expect(html.match(/data-key="line:[^"]+"/g)).toEqual(['data-key="line:WU"', 'data-key="line:X4"']);
    expect(caption).toBe("days along year, a line for each station");
  });

  it("refuse, not split, a table where an x they draw comes more than once, saying what tells the rows apart, to choose one of or split them by", () => {
    expect(() => painted(linesNode, { table: years, x: "year", y: "days" })).toThrow(/^each year comes more than once: choose one station, or a line for each station$/);
    const gaps: Table = { ...years, rows: years.rows.filter((row) => row["station"] === "WU" || row["days"] === null) };
    expect(painted(linesNode, { table: gaps, x: "year", y: "days" }).painting, "a row with nothing to draw draws no point").toBeDefined();
  });
});

describe("what is named in an order of its own", () => {
  const seasons: Table = {
    columns: [
      { name: "hour", kind: "number", key: true },
      { name: "season", kind: "text", key: true, order: ["winter", "spring", "summer", "autumn"] },
      { name: "no2", kind: "number" },
    ],
    rows: ["autumn", "spring", "summer", "winter"].flatMap((season, at) => [1, 2].map((hour) => ({ hour, season, no2: at + hour }))),
    credits: [],
  };

  it("is drawn in that order, a line or a colour each, not in the order the rows come in", () => {
    expect(painting(linesNode, { table: seasons, x: "hour", y: "no2", split: "season" }).html.match(/data-key="line:[^"]+"/g)).toEqual(['data-key="line:winter"', 'data-key="line:spring"', 'data-key="line:summer"', 'data-key="line:autumn"']);
    expect(painting(scatterNode, { table: seasons, x: "hour", y: "no2", colour: "season" }).html.match(/<text[^>]*>(winter|spring|summer|autumn)<\/text>/g)?.map((label) => label.replace(/<[^>]*>/g, ""))).toEqual(["winter", "spring", "summer", "autumn"]);
  });
});

describe("lines of two columns", () => {
  it("draw a line for each, named after it", () => {
    const both: Table = { columns: [{ name: "month", kind: "number" }, { name: "clean", kind: "number" }, { name: "debt", kind: "number" }], rows: [{ month: 1, clean: 1, debt: 2 }, { month: 2, clean: 3, debt: 3 }] };
    const { html, caption } = painting(linesNode, { table: both, x: "month", y: "clean", and: "debt" });
    expect(html.match(/data-key="line:[^"]+"/g)).toEqual(['data-key="line:clean"', 'data-key="line:debt"']);
    expect(caption).toBe("clean and debt along month");
  });
});

describe("a scatter", () => {
  it("draws a dot for each row with both, says r in its caption, and fits the line when asked", () => {
    const { html, caption } = painting(scatterNode, { table: years, x: "year", y: "days", fit: true, colour: "station", label: "station" });
    expect(html.match(/class="dot/g)?.length).toBe(4);
    expect(html).toContain('class="fit"');
    expect(caption).toMatch(/^days against year, 4 rows, r = /);
  });

  it("left to choose its columns, draws what was measured against what was measured, not the year that says which row a row is", () => {
    const rainy: Table = { columns: [{ name: "year", kind: "number", key: true }, { name: "days", kind: "number" }, { name: "rain", kind: "number" }], rows: [2024, 2025, 2026].map((year, at) => ({ year, days: 30 + 5 * at, rain: 400 - 20 * at * at })) };
    expect(painted(scatterNode, { table: rainy, fit: false }).settled).toEqual({ x: "days", y: "rain" });
  });

  it("leaves the line out when asked to", () => {
    expect(painting(scatterNode, { table: years, x: "year", y: "days", fit: false }).html).not.toContain('class="fit"');
  });

  it("names each dot by the column asked for, as whoever points at one reads it", () => {
    const named = (label?: string) => painting(scatterNode, { table: years, x: "year", y: "days", fit: false, ...(label && { label }) }).html.match(/<title>[^<]*<\/title>/g)?.map((title) => title.replace(/<[^>]*>/g, ""));
    expect(named("station")).toEqual(["WU: 2024, 30", "WU: 2025, 40", "WU: 2026, 33", "X4: 2024, 50"]);
    expect(named(), "unnamed, each by its place").toEqual(["0: 2024, 30", "1: 2025, 40", "2: 2026, 33", "3: 2024, 50"]);
  });
});

describe("a heat map", () => {
  it("draws a cell for each pair of values that has one, the mean of any rows that share it", () => {
    const { html, caption } = painting(heatmapNode, { table: years, x: "year", y: "station", value: "days" });
    expect(html.match(/class="cell"/g)?.length).toBe(4);
    expect(caption).toBe("days by year and station");
  });
});

describe("a heat map left to choose its columns", () => {
  it("is as deep as what was measured, though a month that says which row a row is comes before it", () => {
    const monthly: Table = { ...years, columns: [...years.columns.slice(0, 2), { name: "month", kind: "number", key: true }, { name: "days", kind: "number", unit: "nights" }], rows: years.rows.slice(0, 4).map(({ whole: _, ...row }) => ({ ...row, month: 7 })) };
    expect(painted(heatmapNode, { table: monthly }).settled).toEqual({ x: "station", y: "year", value: "days" });
  });
});

describe("a table, and a number, on the board", () => {
  it("shows the table's first rows", () => {
    expect(painting(showTableNode, { table: years, rows: 2 }).html).toContain("and 3 rows more");
  });

  it("shows one number, large, with its unit, and says it at its node's foot rather than twice on the board", () => {
    const { painting: shown, said } = painted(readoutNode, { value: -0.4213, unit: "r" });
    expect(shown?.html).toContain("−0.421");
    expect(shown?.caption).toBeUndefined();
    expect(said).toBe("−0.421 r");
  });

  it("shows a change it is handed with its sign, what it is for and which way it goes, where the node it comes from says it is one: a trend's, a decade", () => {
    const decade = { per: "a decade", over: "each decade" };
    const handed = (value: number, unit?: string) => readoutNode.run({ value, ...(unit && { unit }), about: "along the straight line" }, { read: () => "", changeOf: (input) => (input === "value" ? decade : undefined) });
    const rising = handed(5.6523, "days");
    expect(rising.said).toBe("+5.65 days a decade, more each decade");
    expect(rising.painting?.html).toBe('<div class="bp-readout"><span class="value">+5.65</span><span class="unit"> days a decade</span><p class="way">more each decade</p><p class="about">along the straight line</p></div>');
    expect([handed(-0.627, "µg/m³").said, handed(0).said]).toEqual(["−0.627 µg/m³ a decade, less each decade", "0 a decade, the same each decade"]);
    expect(painted(readoutNode, { value: 5.6523, unit: "days" }).said, "a figure that is no change has no sign").toBe("5.65 days");
  });

  /** What the board says of a number an edit changed — +16.53 days a decade, was +5.65 — is read from what the number is, not from its markup. */
  it("says what number it shows, and in what, apart from how it is drawn: with its sign where it is a change, and under words of a reader's own too", () => {
    const decade = { per: "a decade", over: "each decade" };
    const rising = readoutNode.run({ value: 5.6523, unit: "days", caption: "Faint: a year not measured whole." }, { read: () => "", changeOf: (input) => (input === "value" ? decade : undefined) });
    expect(rising.painting?.figure).toEqual({ said: "+5.65", unit: "days a decade" });
    expect(painting(readoutNode, { value: -0.4213 }).figure, "a number in nothing").toEqual({ said: "−0.421" });
  });
});

/** What David asked of the blueprints: words a reader writes, shown on the pictures. */
describe("a reader's own words, under any picture", () => {
  const WORDS = "Faint: a year not measured whole.";
  it("are carried by every picture painted with them, under what it says of itself, and by none painted without", () => {
    const pictures: [NodeKind, Record<string, unknown>][] = [
      [barsNode, { table: { ...years, rows: years.rows.slice(0, 3) }, x: "year", y: "days", faded: "whole" }],
      [linesNode, { table: years, x: "year", y: "days", split: "station" }],
      [scatterNode, { table: years, x: "year", y: "days", fit: true }],
      [heatmapNode, { table: years, x: "year", y: "station", value: "days" }],
      [showTableNode, { table: years, rows: 2 }],
      [readoutNode, { value: 5.65, unit: "days" }],
    ];
    expect(pictures.map(([kind, inputs]) => [kind.name, painting(kind, { ...inputs, caption: WORDS }).words])).toEqual(pictures.map(([kind]) => [kind.name, WORDS]));
    expect(pictures.filter(([kind, inputs]) => painting(kind, inputs).words !== undefined).map(([kind]) => kind.name)).toEqual([]);
    expect(painting(barsNode, { table: { ...years, rows: years.rows.slice(0, 3) }, x: "year", y: "days", caption: WORDS }).caption, "what it says of itself, kept").toBe("days by year, 3 bars");
  });
});
