import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Blueprint, PlacedNode } from "../../blueprint/Blueprint";
import { NODE } from "../../blueprint/layout/NODE";
import { nodeShapeOf } from "../../blueprint/layout/nodeShapeOf";
import { placedAfter } from "./placedAfter";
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
/** A wire from a node's table into another's. */
const table = (from: string, to: string) => ({ from: { node: from, pin: "table" }, to: { node: to, pin: "table" } });
/** How the canvas stands a step it puts in after what it follows, making room before what reads it. */
const asPut = (blueprint: Blueprint, step: Parameters<typeof placedAfter>[2]) => placedAfter(blueprint, aKit, step);

describe("where the nodes a text names anew stand", () => {
  it("stands one fed by a node that stands a column to the right of it, level with it where there is room, and moves nothing else", () => {
    const written: Blueprint = { nodes: [node("n", "nights"), node("anew", "show-table")], wires: [{ from: { node: "n", pin: "table" }, to: { node: "anew", pin: "table" } }] };
    expect(standing(placedAnew(written, aKit, ["anew"], asPut))).toEqual({ n: [0, 0], anew: [COLUMN, level("show-table")] });
  });

  it("stands one where nothing else stands, down or up its column, where another stands where it would", () => {
    const written: Blueprint = { nodes: [...NIGHTS, node("anew", "show-table")], wires: [...FED, { from: { node: "n", pin: "table" }, to: { node: "anew", pin: "table" } }] };
    const placed = placedAnew(written, aKit, ["anew"], asPut);
    expect([at(placed, "anew").x, onAnother(placed)]).toEqual([COLUMN, []]);
    expect(standing(placed), "the rest where they stood").toMatchObject(standing({ ...written, nodes: NIGHTS }));
  });

  it("stands one that feeds a node already standing to the left of the input it feeds, as a dial stands", () => {
    const written: Blueprint = { nodes: [...NIGHTS, node("from", "dial")], wires: [...FED, { from: { node: "from", pin: "value" }, to: { node: "n", pin: "from" } }] };
    const placed = placedAnew(written, aKit, ["from"], asPut);
    expect([at(placed, "from").x + NODE.dial <= 0, onAnother(placed)]).toEqual([true, []]);
  });

  it("stands one with no wire under the node written before it, as a note stands under what it is about", () => {
    const written: Blueprint = { nodes: [...NIGHTS.slice(0, 2), node("tip", "note"), NIGHTS[2] as PlacedNode], wires: FED };
    const placed = placedAnew(written, aKit, ["tip"], asPut);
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
    const placed = placedAnew(written, aKit, ["chart", "some"], asPut);
    expect([at(placed, "some").x, at(placed, "chart").x, onAnother(placed)]).toEqual([COLUMN, 2 * COLUMN, []]);
  });

  /** The study's change of the method, made in the text: a filter written after a step, and what read that step made to read it. */
  it("stands one written between a node that stands and what read it, as a filter put in a chain, in a column of its own after what feeds it, level with it, and whatever stood after that a column further on, as a step put in stands", () => {
    const written: Blueprint = { nodes: [...NIGHTS, node("some", "keep")], wires: [table("n", "some"), table("some", "bars"), table("some", "trend")] };
    expect(standing(placedAnew(written, aKit, ["some"], asPut))).toEqual({ n: [0, 0], bars: [2 * COLUMN, 0], trend: [2 * COLUMN, 300], some: [COLUMN, level("keep")] });
  });

  it("stands two written one after the other into a chain each in a column of its own, whichever the text writes first, and whatever stood after them as many columns further on", () => {
    const written: Blueprint = { nodes: [...NIGHTS, node("late", "keep"), node("early", "keep")], wires: [table("n", "early"), table("early", "late"), table("late", "bars"), table("late", "trend")] };
    const placed = placedAnew(written, aKit, ["late", "early"], asPut);
    expect([["early", "late", "bars", "trend"].map((id) => at(placed, id).x), onAnother(placed)]).toEqual([[COLUMN, 2 * COLUMN, 3 * COLUMN, 3 * COLUMN], []]);
  });

  /** A text written by hand can wire a circle, which nothing can run, and which is still to be drawn. */
  it("follows what reads a step written anew round a circle once, and stands each node of it", () => {
    const written: Blueprint = {
      nodes: [node("n", "nights"), node("both", "join"), node("again", "keep")],
      wires: [
        { from: { node: "n", pin: "table" }, to: { node: "both", pin: "left" } },
        { from: { node: "again", pin: "table" }, to: { node: "both", pin: "right" } },
        table("both", "again"),
      ],
    };
    const placed = placedAnew(written, aKit, ["both", "again"], asPut);
    expect([at(placed, "both").x, at(placed, "again").x, onAnother(placed)]).toEqual([COLUMN, 2 * COLUMN, []]);
  });

  /** Reading a text leaves a node whose line does not say where at the top left: a node still to stand would otherwise put another out of its place. */
  it("counts in the way only what stands: one still to stand, where reading the text left it, stands in the way of none", () => {
    const written: Blueprint = { nodes: [node("n", "nights", -COLUMN, 0), node("first", "show-table"), node("second", "show-table")], wires: [table("n", "first"), table("n", "second")] };
    const placed = placedAnew(written, aKit, ["first", "second"], asPut);
    expect([standing(placed)["first"], onAnother(placed)]).toEqual([[0, level("show-table")], []]);
  });

  it("moves nothing for a name the blueprint has no node of", () => {
    const written: Blueprint = { nodes: NIGHTS, wires: FED };
    expect(placedAnew(written, aKit, ["gone"], asPut)).toEqual(written);
  });

  it("stands one with no wire and nothing written before it where nothing else stands, the rest where they stood", () => {
    const written: Blueprint = { nodes: [node("tip", "note"), ...NIGHTS], wires: FED };
    const placed = placedAnew(written, aKit, ["tip"], asPut);
    expect(onAnother(placed)).toEqual([]);
    expect(standing(placed)).toMatchObject(standing({ ...written, nodes: NIGHTS }));
  });
});
