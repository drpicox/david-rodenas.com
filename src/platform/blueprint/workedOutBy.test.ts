import { describe, expect, it } from "vitest";
import { aKit } from "./aKit";
import type { Blueprint, PlacedNode } from "./Blueprint";
import { workedOutBy } from "./workedOutBy";

const node = (id: string, kind: string, values: PlacedNode["values"] = {}): PlacedNode => ({ id, kind, x: 0, y: 0, values });
const wire = (from: string, pin: string, to: string, into: string) => ({ from: { node: from, pin }, to: { node: to, pin: into } });

/** The nights of each year, a bar a year, and the trend of them, its change each decade on the board, as Nights that do not cool has it. */
const NIGHTS: Blueprint = {
  nodes: [node("n", "nights"), node("bars", "bars"), node("trend", "trend", { y: "nights" }), node("readout", "readout"), node("table", "show-table"), node("written", "readout", { value: 3 })],
  wires: [wire("n", "table", "bars", "table"), wire("n", "table", "trend", "table"), wire("trend", "per-ten", "readout", "value"), wire("n", "table", "table", "table")],
};

describe("the node that works out what a picture of the board shows", () => {
  /**
   * What every reader who tried the blueprints was asked to find, and landed
   * one wire short of: the board's title took them to the number that only
   * shows the change each decade, and they had to follow its wire back to the
   * trend that works it out.
   */
  it("is, for a number that shows what it is handed, the node that hands it over: the change each decade is worked out by the trend", () => {
    expect(workedOutBy(NIGHTS, aKit, "readout")).toBe("trend");
  });

  it("is, for a table shown as it comes, the node it comes from", () => {
    expect(workedOutBy(NIGHTS, aKit, "table")).toBe("n");
  });

  it("is the picture's own node where it draws what it shows, a chart from a table; and where nothing hands it what it shows, a number written on it by hand; or where its kind is not known", () => {
    expect(workedOutBy(NIGHTS, aKit, "bars")).toBe("bars");
    expect(workedOutBy(NIGHTS, aKit, "written")).toBe("written");
    expect(workedOutBy({ nodes: [node("x", "weather")], wires: [] }, aKit, "x")).toBe("x");
  });
});
