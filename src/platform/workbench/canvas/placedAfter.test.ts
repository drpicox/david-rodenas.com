import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Blueprint } from "../../blueprint/Blueprint";
import { NODE } from "../../blueprint/layout/NODE";
import { nodeShapeOf } from "../../blueprint/layout/nodeShapeOf";
import { placedAfter } from "./placedAfter";

const TABLE = { node: "n", pin: "table" };
/** Where a step stands level with what feeds it: the wire out of Nights' table running straight into its own. */
const level = (kind: string) => NODE.header + NODE.row / 2 - (nodeShapeOf(aKit.kinds.get(kind)).inputs.get("table")?.y ?? 0);
/** A column further right: a node's width and the gap the tidying leaves between two columns. */
const COLUMN = NODE.width + 80;
const standing = (blueprint: Blueprint) => Object.fromEntries(blueprint.nodes.map((node) => [node.id, [node.x, node.y]]));

/** Nights read by a picture and a trend, its figure on the board, a dial standing apart on the left; and a filter put in after Nights, standing nowhere yet. */
const PUT_IN: Blueprint = {
  nodes: [
    { id: "apart", kind: "dial", x: -400, y: 0, values: {} },
    { id: "n", kind: "nights", x: 0, y: 0, values: {} },
    { id: "bars", kind: "bars", x: COLUMN, y: 0, values: {} },
    { id: "trend", kind: "trend", x: COLUMN, y: 220, values: {} },
    { id: "readout", kind: "readout", x: 2 * COLUMN, y: 220, values: {} },
    { id: "keep", kind: "keep", x: 0, y: 0, values: {} },
  ],
  wires: [
    { from: { node: "keep", pin: "table" }, to: { node: "bars", pin: "table" } },
    { from: { node: "keep", pin: "table" }, to: { node: "trend", pin: "table" } },
    { from: { node: "trend", pin: "per-ten" }, to: { node: "readout", pin: "value" } },
    { from: TABLE, to: { node: "keep", pin: "table" } },
  ],
};

describe("where a step put in stands", () => {
  it("stands, put in the chain, a column to the right of what it follows and level with it; what read that, and everything else on that side, a column further right", () => {
    const placed = placedAfter(PUT_IN, aKit, { id: "keep", feeds: [TABLE], into: "table", readers: ["bars", "trend"] });
    expect(standing(placed)).toEqual({ apart: [-400, 0], n: [0, 0], bars: [2 * COLUMN, 0], trend: [2 * COLUMN, 220], readout: [3 * COLUMN, 220], keep: [COLUMN, level("keep")] });
    expect(placed.nodes.map((node) => node.id), "in the order they were").toEqual(PUT_IN.nodes.map((node) => node.id));
    expect(placed.wires).toBe(PUT_IN.wires);
  });

  it("moves, with what read it, whatever stands right against what it follows, as a hand may leave it, so that nothing is left under the step", () => {
    const right = nodeShapeOf(aKit.kinds.get("nights")).width;
    const against: Blueprint = { ...PUT_IN, nodes: PUT_IN.nodes.map((node) => (node.id === "bars" ? { ...node, x: right } : node)) };
    const placed = placedAfter(against, aKit, { id: "keep", feeds: [TABLE], into: "table", readers: ["bars", "trend"] });
    const { keep, bars } = standing(placed);
    expect(bars?.[0], "a column to the right of the step").toBe((keep?.[0] ?? 0) + COLUMN);
  });

  it("moves nothing where what read it stands far enough to the right already", () => {
    const far: Blueprint = { ...PUT_IN, nodes: PUT_IN.nodes.map((node) => (node.x >= COLUMN ? { ...node, x: node.x + COLUMN } : node)) };
    const placed = placedAfter(far, aKit, { id: "keep", feeds: [TABLE], into: "table", readers: ["bars", "trend"] });
    expect(standing(placed)).toEqual({ ...standing(far), keep: [COLUMN, level("keep")] });
  });

  it("stands, set beside what it follows, a column to its right where nothing else stands, and moves nothing", () => {
    const beside: Blueprint = { ...PUT_IN, nodes: [...PUT_IN.nodes.slice(0, -1), { id: "summary", kind: "summary", x: 0, y: 0, values: {} }] };
    const placed = placedAfter(beside, aKit, { id: "summary", feeds: [TABLE], into: "table", readers: [] });
    const { summary, ...rest } = standing(placed);
    expect(rest).toEqual(standing({ ...beside, nodes: beside.nodes.slice(0, -1) }));
    expect(summary?.[0]).toBe(COLUMN);
    const box = (id: string) => {
      const node = placed.nodes.find((each) => each.id === id)!;
      const shape = nodeShapeOf(aKit.kinds.get(node.kind));
      return { top: node.y, bottom: node.y + shape.height, left: node.x, right: node.x + shape.width };
    };
    const clear = (one: ReturnType<typeof box>, other: ReturnType<typeof box>) => one.bottom <= other.top || other.bottom <= one.top || one.right <= other.left || other.right <= one.left;
    expect(["bars", "trend"].filter((id) => !clear(box("summary"), box(id))), "clear of the picture and the trend standing in that column").toEqual([]);
  });

  it("is the blueprint as it was where there is no such step", () => {
    expect(placedAfter(PUT_IN, aKit, { id: "gone", feeds: [TABLE], into: "table", readers: [] })).toBe(PUT_IN);
  });
});
