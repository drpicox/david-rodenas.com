import { describe, expect, it } from "vitest";
import { changesAlong } from "./changesAlong";

describe("how the figures of a straight line are read, as changes along what it runs along", () => {
  it("along the years: a decade, a year, and from the first year it was fitted through to the last, each with when it goes one way or the other", () => {
    expect(changesAlong("year", 2006, 2025)).toEqual({
      "per-ten": { per: "a decade", over: "each decade" },
      slope: { per: "a year", over: "each year" },
      change: { per: "from 2006 to 2025", over: "in 2025 than in 2006" },
    });
  });

  it("along anything else: ten of it and one of it, by its name, and from where it starts to where it ends, going one way or the other as it rises", () => {
    expect(changesAlong("tm", 12.5, 28.25)).toEqual({
      "per-ten": { per: "for each ten of tm", over: "as tm rises" },
      slope: { per: "for each one of tm", over: "as tm rises" },
      change: { per: "from 12.5 to 28.25 of tm", over: "as tm rises" },
    });
  });
});
