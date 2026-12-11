import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Blueprint } from "../../blueprint/Blueprint";
import { NODE } from "../../blueprint/layout/NODE";
import { nodeShapeOf } from "../../blueprint/layout/nodeShapeOf";
import { sceneOf } from "./sceneOf";

/** A dial turning where a source starts, the source's table drawn as bars, and a wire into a node that is not there. */
const BLUEPRINT: Blueprint = {
  nodes: [
    { id: "from", kind: "dial", x: 0, y: 0, values: { value: 2010 } },
    { id: "n", kind: "nights", x: 300, y: 40, values: {} },
    { id: "bars", kind: "bars", x: 640, y: 10, values: {} },
  ],
  wires: [
    { from: { node: "from", pin: "value" }, to: { node: "n", pin: "from" } },
    { from: { node: "n", pin: "table" }, to: { node: "bars", pin: "table" } },
    { from: { node: "n", pin: "table" }, to: { node: "gone", pin: "table" } },
  ],
};
const nights = nodeShapeOf(aKit.kinds.get("nights"));

describe("where everything of a blueprint stands on the canvas", () => {
  const scene = sceneOf(BLUEPRINT, aKit);

  it("stands every node in a box as big as its kind draws it, a dial narrower", () => {
    expect(scene.nodes.map(({ id, box }) => [id, box])).toEqual([
      ["from", { x: 0, y: 0, width: NODE.dial, height: nodeShapeOf(aKit.kinds.get("dial")).height }],
      ["n", { x: 300, y: 40, width: NODE.width, height: nights.height }],
      ["bars", { x: 640, y: 10, width: NODE.width, height: nodeShapeOf(aKit.kinds.get("bars")).height }],
    ]);
  });

  it("stands every pin where its node draws it, an output on its right edge and an input on its left; none, for a pin or a node that is not there", () => {
    expect(scene.pin("n", "table", "output")).toEqual({ x: 300 + NODE.width, y: 40 + nights.outputs.get("table")!.y });
    expect(scene.pin("n", "from", "input")).toEqual({ x: 300, y: 40 + nights.inputs.get("from")!.y });
    expect(scene.pin("from", "value", "output")).toEqual({ x: NODE.dial, y: NODE.header + NODE.row / 2 });
    expect([scene.pin("n", "nothing", "input"), scene.pin("gone", "table", "input")]).toEqual([null, null]);
  });

  it("runs every wire from the pin of its output to the pin of its input, in the colour of what the output gives; a wire into a node that is not there is not drawn", () => {
    expect(scene.wires.map(({ wire, from, to, type }) => [wire.to.node, from, to, type])).toEqual([
      ["n", scene.pin("from", "value", "output"), scene.pin("n", "from", "input"), "value"],
      ["bars", scene.pin("n", "table", "output"), scene.pin("bars", "table", "input"), "table"],
    ]);
  });

  it("says which inputs of a node a wire goes into, and which of its outputs one comes out of", () => {
    expect([[...scene.wiredInto("n")], [...scene.wiredOutOf("n")], [...scene.wiredInto("from")]]).toEqual([["from"], ["table"], []]);
  });

  it("holds every node in one rectangle, and some of them in another; none, for no nodes", () => {
    expect(scene.bounds).toEqual({ x: 0, y: 0, width: 640 + NODE.width, height: Math.max(40 + nights.height, 10 + nodeShapeOf(aKit.kinds.get("bars")).height) });
    expect(scene.around(["from", "n"])).toEqual({ x: 0, y: 0, width: 300 + NODE.width, height: 40 + nights.height });
    expect([scene.around(["gone"]), sceneOf({ nodes: [], wires: [] }, aKit).bounds]).toEqual([null, null]);
  });

  it("takes into a rectangle the nodes it meets, each by its own size: one drawn beside a dial, where a node of the usual width would reach, takes nothing", () => {
    expect(scene.within({ x: -10, y: -10, width: 320, height: 60 })).toEqual(["from", "n"]);
    expect(scene.within({ x: NODE.dial + 10, y: 0, width: 30, height: 30 })).toEqual([]);
  });

  it("calls each node what the canvas calls it: its own title, or else its kind's", () => {
    const titled = sceneOf({ nodes: [{ id: "bars", kind: "bars", title: "Nights a year", x: 0, y: 0, values: {} }], wires: [] }, aKit);
    expect([titled.title("bars"), scene.title("n"), scene.title("gone")]).toEqual(["Nights a year", "Nights", "gone"]);
  });

  it("says what each pin is, as its node's kind has it: the label the canvas shows, what flows along it, and how an input is written, where its kind says", () => {
    expect(scene.declared("bars", "y", "input")).toEqual({ label: "height", type: "text" });
    expect(scene.declared("bars", "faded", "input")).toEqual({ label: "faint unless", type: "text", hint: aKit.kinds.get("bars")?.inputs.find((pin) => pin.name === "faded")?.hint });
    expect(scene.declared("n", "table", "output")).toEqual({ label: "table", type: "table" });
    expect([scene.declared("n", "table", "input"), scene.declared("gone", "table", "output")]).toEqual([null, null]);
  });
});
