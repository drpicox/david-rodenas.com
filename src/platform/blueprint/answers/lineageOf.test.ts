import { describe, expect, it } from "vitest";
import type { Blueprint, Wire } from "../Blueprint";
import { lineageOf } from "./lineageOf";

const node = (id: string, kind: string) => ({ id, kind, x: 0, y: 0, values: {} });
const wire = (from: string, pin: string, to: string, into: string): Wire => ({ from: { node: from, pin }, to: { node: to, pin: into } });
/** The wires a lineage stands on, as a bench lights them: those into its nodes. */
const wiresOf = (blueprint: Blueprint, lineage: ReadonlySet<string>) =>
  blueprint.wires
    .filter((each) => lineage.has(each.to.node))
    .map((each) => `${each.from.node} → ${each.to.node}.${each.to.pin}`)
    .sort();

/** Nights that do not cool, as the page of blueprints writes it: a bar a year, and the trend of the whole years, its change each decade on the board. */
const NIGHTS: Blueprint = {
  nodes: [node("station", "dial"), node("kind", "dial"), node("days", "weather-days"), node("bars", "bars"), node("whole", "keep"), node("trend", "trend"), node("readout", "readout")],
  wires: [
    wire("station", "value", "days", "station"),
    wire("kind", "value", "days", "kind"),
    wire("days", "table", "bars", "table"),
    wire("days", "table", "whole", "table"),
    wire("whole", "table", "trend", "table"),
    wire("trend", "per-ten", "readout", "value"),
  ],
};

describe("what a node stands on", () => {
  /**
   * What the readers who tried the blueprints looked for, following the
   * change each decade back to the node that works it out: the steps it is
   * made of, which a bench keeps lit while the rest stands back.
   */
  it("is itself and every node a wire brings something from, however far back: the change each decade stands on the trend, the whole years, the days, the station and the kind of day, and not on the bars beside them", () => {
    const lineage = lineageOf(NIGHTS, "readout");
    expect([...lineage].sort()).toEqual(["days", "kind", "readout", "station", "trend", "whole"]);
    expect(wiresOf(NIGHTS, lineage), "the wires between them, and not the one into the bars").toEqual(["days → whole.table", "kind → days.kind", "station → days.station", "trend → readout.value", "whole → trend.table"]);
  });

  it("is, for a picture drawn from a table, the table's source and the dials it is turned by, and none of what else reads that table", () => {
    const lineage = lineageOf(NIGHTS, "bars");
    expect([...lineage].sort()).toEqual(["bars", "days", "kind", "station"]);
    expect(wiresOf(NIGHTS, lineage)).toEqual(["days → bars.table", "kind → days.kind", "station → days.station"]);
  });

  it("brings every wire into it from within it, so that a bench lights the wires it stands on by where they go", () => {
    for (const id of NIGHTS.nodes.map((each) => each.id)) {
      const lineage = lineageOf(NIGHTS, id);
      expect(NIGHTS.wires.filter((each) => lineage.has(each.to.node) && !lineage.has(each.from.node)), id).toEqual([]);
    }
  });

  it("is the node alone where nothing feeds it, nothing where it is not there, and ends where wires run round in a circle", () => {
    expect([...lineageOf(NIGHTS, "station")]).toEqual(["station"]);
    expect([...lineageOf(NIGHTS, "gone")]).toEqual([]);
    const circle: Blueprint = { nodes: [node("a", "keep"), node("b", "keep")], wires: [wire("a", "table", "b", "table"), wire("b", "table", "a", "table")] };
    expect([...lineageOf(circle, "a")].sort()).toEqual(["a", "b"]);
  });
});
