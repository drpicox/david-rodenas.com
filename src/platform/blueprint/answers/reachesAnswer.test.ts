import { describe, expect, it } from "vitest";
import { aKit } from "../aKit";
import type { Blueprint } from "../Blueprint";
import { reachesAnswer } from "./reachesAnswer";

const node = (id: string, kind: string) => ({ id, kind, x: 0, y: 0, values: {} });
const wire = (from: string, pin: string, to: string, into: string) => ({ from: { node: from, pin }, to: { node: to, pin: into } });

describe("whether a node is on the way to an answer of the board", () => {
  it("is so of a picture, and of every node a wire brings to one, however far round", () => {
    const blueprint: Blueprint = {
      nodes: [node("place", "dial"), node("n", "nights"), node("keep", "keep"), node("trend", "trend"), node("readout", "readout"), node("bars", "bars")],
      wires: [wire("place", "value", "n", "place"), wire("n", "table", "keep", "table"), wire("keep", "table", "trend", "table"), wire("trend", "per-ten", "readout", "value"), wire("n", "table", "bars", "table")],
    };
    expect(blueprint.nodes.map((each) => reachesAnswer(blueprint, aKit, each.id))).toEqual([true, true, true, true, true, true]);
  });

  /** The filter the readers who tried the blueprints added, and set to keep some years, which kept them where no one looked. */
  it("is not so of a node that feeds no picture: a filter set beside a table, a statistic whose figure nothing shows, a dial that turns nothing", () => {
    const blueprint: Blueprint = {
      nodes: [node("n", "nights"), node("bars", "bars"), node("keep", "keep"), node("trend", "trend"), node("lone", "dial")],
      wires: [wire("n", "table", "bars", "table"), wire("n", "table", "keep", "table"), wire("keep", "table", "trend", "table")],
    };
    expect(["n", "bars", "keep", "trend", "lone"].map((id) => reachesAnswer(blueprint, aKit, id))).toEqual([true, true, false, false, false]);
  });

  it("is so of nothing where nothing paints, nor of a node that is not there, and ends where wires run round in a circle", () => {
    const circle: Blueprint = { nodes: [node("a", "keep"), node("b", "keep")], wires: [wire("a", "table", "b", "table"), wire("b", "table", "a", "table")] };
    expect([reachesAnswer(circle, aKit, "a"), reachesAnswer(circle, aKit, "gone")]).toEqual([false, false]);
  });
});
