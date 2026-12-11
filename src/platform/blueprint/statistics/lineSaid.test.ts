import { describe, expect, it } from "vitest";
import { lineSaid } from "./lineSaid";
import type { StraightLine } from "../StraightLine";

const nights: StraightLine = { x: "year", y: "days", slope: 0.56523, intercept: -1130, from: 2006, to: 2025 };

describe("a straight line, said by how much it changes", () => {
  it("says it for each decade along the years, with its sign, in what it is counted in", () => {
    expect(lineSaid(nights, "days")).toBe("+5.65 days a decade");
    expect(lineSaid({ ...nights, slope: -0.0627 }, "µg/m³")).toBe("−0.627 µg/m³ a decade");
  });

  it("says it for each ten of anything else it runs along, by its name", () => {
    expect(lineSaid({ ...nights, x: "tm", slope: 0.12 }, "µg/m³")).toBe("+1.2 µg/m³ for each ten of tm");
  });

  /** The trend's own foot said +5.65 a decade, beside bars and a number that said +5.65 days a decade of the same line. */
  it("says what it is counted in by its unit, or else by the name of the column it is fitted through, and no sign where it does not move", () => {
    expect(lineSaid({ ...nights, unit: "nights" })).toBe("+5.65 nights a decade");
    expect(lineSaid(nights)).toBe("+5.65 days a decade");
    expect(lineSaid({ ...nights, slope: 0 })).toBe("0 days a decade");
  });
});
