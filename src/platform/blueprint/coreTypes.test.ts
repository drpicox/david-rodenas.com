import { describe, expect, it } from "vitest";
import { coreTypes } from "./coreTypes";
import type { Table } from "./Table";

const type = (name: string) => coreTypes.find((each) => each.name === name)!;

const months: Table = {
  columns: [
    { name: "year", kind: "number" },
    { name: "month", kind: "number" },
    { name: "tx", kind: "number", unit: "°C" },
  ],
  rows: [
    { year: 2024, month: 7, tx: 31.2 },
    { year: 2024, month: 8, tx: 32 },
  ],
};

describe("what flows along the wires every blueprint has", () => {
  it("says a table by its rows and its columns", () => {
    expect(type("table").describe(months)).toBe("2 rows · year, month, tx");
  });

  it("says one row as a row, and long lists of columns short", () => {
    const wide: Table = { columns: "abcdefgh".split("").map((name) => ({ name, kind: "number" as const })), rows: [{}] };
    expect(type("table").describe(wide)).toBe("1 row · a, b, c, d, e, f +2");
  });

  it("says a straight line by how much it changes for each ten of what it runs along: a decade, along the years", () => {
    expect(type("line").describe({ x: "year", y: "days", slope: 0.565, intercept: -1130, from: 2006, to: 2025 })).toBe("+5.65 days a decade");
    expect(type("line").describe({ x: "tm", y: "no2", unit: "µg/m³", slope: -0.12, intercept: 40, from: 3, to: 27 })).toBe("−1.2 µg/m³ for each ten of tm");
    expect([type("line").label, type("line").writable], "a line is fitted by a trend, never written").toEqual(["a straight line", undefined]);
  });

  it("says a number as it would be read, words as they are, and yes and no", () => {
    expect(type("number").describe(-0.4213)).toBe("−0.421");
    expect(type("text").describe("year month")).toBe("“year month”");
    expect(["yes", "1", 1, true, "no", 0, false, "maybe"].map(type("flag").describe)).toEqual(["yes", "yes", "yes", "yes", "no", "no", "no", "no"]);
  });

  /** Pointed at, the wire from a dial set to yes said it carried a dial's value: true, read here as yes or no. */
  it("says a dial's value as what it holds: a number as it would be read, words as they are, and yes or no", () => {
    expect([2010, -0.4213, "X4", true, false].map(type("value").describe)).toEqual(["2010", "−0.421", "X4", "yes", "no"]);
  });

  it("lets a dial's value go into a number, some words, or yes and no, made into each", () => {
    const into = type("value").becomes!;
    expect(into["number"]?.("12.5")).toBe(12.5);
    expect(into["text"]?.(8019058)).toBe("8019058");
    expect(into["flag"]?.("yes")).toBe(true);
    expect(into["flag"]?.(false)).toBe(false);
  });

  /** A node is handed yes or no, never neither: a value that says neither is no, as the text writes it where it reads it. */
  it("lets a dial's value go into yes or no as the text reads it: 1 is yes, and anything that is neither yes nor no is no", () => {
    const into = type("value").becomes!;
    expect(["1", 1, "on", "0", "maybe", 2].map((value) => into["flag"]?.(value))).toEqual([true, true, true, false, false, false]);
  });

  it("colours each by a custom property of its own", () => {
    expect(coreTypes.map((each) => each.colour)).toEqual(["--bp-number", "--bp-text", "--bp-flag", "--bp-table", "--bp-line", "--bp-value"]);
  });
});
