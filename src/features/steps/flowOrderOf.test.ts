import { describe, expect, it } from "vitest";
import type { Blueprint, Wire } from "../../platform/blueprint/Blueprint";
import { flowOrderOf } from "./flowOrderOf";

const node = (id: string, kind = "keep") => ({ id, kind, x: 0, y: 0, values: {} });
const wire = (from: string, pin: string, to: string, into: string): Wire => ({ from: { node: from, pin }, to: { node: to, pin: into } });
const blueprint = (ids: readonly string[], wires: readonly Wire[]): Blueprint => ({ nodes: ids.map((id) => node(id)), wires });

describe("the order the data flows in", () => {
  it("is the text's own where the text writes every node after what it reads, as most blueprints are written", () => {
    expect(flowOrderOf(blueprint(["days", "whole", "trend", "readout"], [wire("days", "table", "whole", "table"), wire("whole", "table", "trend", "table"), wire("trend", "per-ten", "readout", "value")]))).toEqual(["days", "whole", "trend", "readout"]);
  });

  /** The first example's bars are written before the trend whose line they draw: read as steps, they come after it, and nothing else moves. */
  it("puts a node after what it reads where the text writes it before, and keeps the text's order of everything else", () => {
    const nights = blueprint(["station", "days", "bars", "whole", "trend", "readout"], [wire("station", "value", "days", "station"), wire("days", "table", "bars", "table"), wire("trend", "line", "bars", "line"), wire("days", "table", "whole", "table"), wire("whole", "table", "trend", "table"), wire("trend", "per-ten", "readout", "value")]);
    expect(flowOrderOf(nights)).toEqual(["station", "days", "whole", "trend", "bars", "readout"]);
  });

  it("puts a text written upside down the right way up", () => {
    expect(flowOrderOf(blueprint(["c", "b", "a"], [wire("a", "table", "b", "table"), wire("b", "table", "c", "table")]))).toEqual(["a", "b", "c"]);
  });

  it("keeps the text's order of nodes nothing joins, and of two that read the same", () => {
    expect(flowOrderOf(blueprint(["note", "a", "late", "early"], [wire("a", "table", "late", "table"), wire("a", "table", "early", "table")]))).toEqual(["note", "a", "late", "early"]);
  });

  it("puts last, as the text has them, the nodes caught in a circle of wires, which no order can place, and whatever waits on them", () => {
    expect(flowOrderOf(blueprint(["x", "a", "b", "c"], [wire("a", "table", "b", "table"), wire("b", "table", "a", "table"), wire("b", "table", "c", "table")]))).toEqual(["x", "a", "b", "c"]);
    expect(flowOrderOf(blueprint(["a", "b"], [wire("b", "table", "b", "table")]))).toEqual(["a", "b"]);
  });

  it("is said of the nodes there are, whatever a wire names that is not there", () => {
    expect(flowOrderOf(blueprint(["a", "b"], [wire("gone", "table", "b", "table"), wire("a", "table", "b", "table")]))).toEqual(["a", "b"]);
  });
});
