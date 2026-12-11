import { describe, expect, it } from "vitest";
import { aKit } from "../blueprint/aKit";
import type { Blueprint, PlacedNode } from "../blueprint/Blueprint";
import { NODE } from "../blueprint/NODE";
import { nodeShapeOf } from "../blueprint/nodeShapeOf";
import { placedAnew } from "./placedAnew";
import { sceneOf } from "./sceneOf";

/** A column further right: a node's width and the gap the tidying leaves between two columns. */
const COLUMN = NODE.width + 80;
/** Where a node fed from Nights' table stands level with it: the wire out of Nights running straight into its own. */
const level = (kind: string, input = "table") => NODE.header + NODE.row / 2 - (nodeShapeOf(aKit.kinds.get(kind)).inputs.get(input)?.y ?? 0);
const at = (blueprint: Blueprint, id: string) => blueprint.nodes.find((node) => node.id === id) as PlacedNode;
const standing = (blueprint: Blueprint) => Object.fromEntries(blueprint.nodes.map((node) => [node.id, [node.x, node.y]]));
/** The nodes that stand on another, each by its own size. */
const onAnother = (blueprint: Blueprint) => {
  const { nodes } = sceneOf(blueprint, aKit);
  return nodes.filter(({ id, box }) => nodes.some((other) => other.id !== id && box.x < other.box.x + other.box.width && other.box.x < box.x + box.width && box.y < other.box.y + other.box.height && other.box.y < box.y + box.height)).map(({ id }) => id);
};

/** Nights, a picture of it a column to its right, and a trend under the picture; whatever a text names anew stands nowhere yet. */
const node = (id: string, kind: string, x = 0, y = 0): PlacedNode => ({ id, kind, x, y, values: {} });
const NIGHTS = [node("n", "nights"), node("bars", "bars", COLUMN, 0), node("trend", "trend", COLUMN, 300)];
const FED = [
  { from: { node: "n", pin: "table" }, to: { node: "bars", pin: "table" } },
  { from: { node: "n", pin: "table" }, to: { node: "trend", pin: "table" } },
];

describe("where the nodes a text names anew stand", () => {
  it("stands one fed by a node that stands a column to the right of it, level with it where there is room, and moves nothing else", () => {
    const written: Blueprint = { nodes: [node("n", "nights"), node("anew", "show-table")], wires: [{ from: { node: "n", pin: "table" }, to: { node: "anew", pin: "table" } }] };
    expect(standing(placedAnew(written, aKit, ["anew"]))).toEqual({ n: [0, 0], anew: [COLUMN, level("show-table")] });
  });

  it("stands one where nothing else stands, down or up its column, where another stands where it would", () => {
    const written: Blueprint = { nodes: [...NIGHTS, node("anew", "show-table")], wires: [...FED, { from: { node: "n", pin: "table" }, to: { node: "anew", pin: "table" } }] };
    const placed = placedAnew(written, aKit, ["anew"]);
    expect([at(placed, "anew").x, onAnother(placed)]).toEqual([COLUMN, []]);
    expect(standing(placed), "the rest where they stood").toMatchObject(standing({ ...written, nodes: NIGHTS }));
  });

  it("stands one that feeds a node already standing to the left of the input it feeds, as a dial stands", () => {
    const written: Blueprint = { nodes: [...NIGHTS, node("from", "dial")], wires: [...FED, { from: { node: "from", pin: "value" }, to: { node: "n", pin: "from" } }] };
    const placed = placedAnew(written, aKit, ["from"]);
    expect([at(placed, "from").x + NODE.dial <= 0, onAnother(placed)]).toEqual([true, []]);
  });

  it("stands one with no wire under the node written before it, as a note stands under what it is about", () => {
    const written: Blueprint = { nodes: [...NIGHTS.slice(0, 2), node("tip", "note"), NIGHTS[2] as PlacedNode], wires: FED };
    const placed = placedAnew(written, aKit, ["tip"]);
    const bars = sceneOf(written, aKit).around(["bars"]);
    expect([at(placed, "tip").x, at(placed, "tip").y >= (bars?.y ?? 0) + (bars?.height ?? 0), onAnother(placed)]).toEqual([COLUMN, true, []]);
  });

  it("stands one fed by another named anew after it, once that one stands, whichever the text writes first", () => {
    const written: Blueprint = {
      nodes: [node("n", "nights"), node("chart", "bars"), node("some", "keep")],
      wires: [
        { from: { node: "n", pin: "table" }, to: { node: "some", pin: "table" } },
        { from: { node: "some", pin: "table" }, to: { node: "chart", pin: "table" } },
      ],
    };
    const placed = placedAnew(written, aKit, ["chart", "some"]);
    expect([at(placed, "some").x, at(placed, "chart").x, onAnother(placed)]).toEqual([COLUMN, 2 * COLUMN, []]);
  });

  it("stands one with no wire and nothing written before it where nothing else stands, the rest where they stood", () => {
    const written: Blueprint = { nodes: [node("tip", "note"), ...NIGHTS], wires: FED };
    const placed = placedAnew(written, aKit, ["tip"]);
    expect(onAnother(placed)).toEqual([]);
    expect(standing(placed)).toMatchObject(standing({ ...written, nodes: NIGHTS }));
  });
});
