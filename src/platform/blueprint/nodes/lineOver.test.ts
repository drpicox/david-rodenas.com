import { describe, expect, it } from "vitest";
import type { StraightLine } from "../StraightLine";
import type { Column } from "../Table";
import { lineOver } from "./lineOver";

const year: Column = { name: "year", kind: "number", key: true };
const days: Column = { name: "days", kind: "number" };
const line: StraightLine = { x: "year", y: "days", slope: 0.5652, intercept: -1130, from: 2006, to: 2025 };

describe("the straight line handed to a picture", () => {
  it("is drawn where it runs along the picture's x and through its y, said in what the picture counts, by the name of its column where it has no unit", () => {
    expect(lineOver(line, year, days, "bars")).toEqual({ line, said: "+5.65 days a decade", fitted: "the straight line fitted from 2006 to 2025", caption: ", and the straight line fitted from 2006 to 2025, +5.65 days a decade" });
    expect(lineOver(line, year, { ...days, unit: "nights" }, "bars")?.said).toBe("+5.65 nights a decade");
  });

  it("is refused along another column, or of another, saying which", () => {
    expect(() => lineOver({ ...line, x: "month" }, year, days, "bars")).toThrow(/^fitted line: it runs along month, and the bars along year$/);
    expect(() => lineOver({ ...line, y: "rain" }, year, days, "lines")).toThrow(/^fitted line: it is of rain, and the lines of days$/);
  });

  it("is nothing where none is handed", () => {
    expect(lineOver(undefined, year, days, "bars")).toBeUndefined();
  });
});
