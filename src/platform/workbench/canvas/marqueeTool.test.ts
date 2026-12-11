import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Blueprint } from "../../blueprint/Blueprint";
import { NODE } from "../../blueprint/layout/NODE";
import { marqueeTool } from "./marqueeTool";
import { sceneOf } from "./sceneOf";

/** A dial, narrower than the rest, a source to its right, and bars far off. */
const BLUEPRINT: Blueprint = {
  nodes: [
    { id: "from", kind: "dial", x: 0, y: 0, values: { value: 2010 } },
    { id: "n", kind: "nights", x: 300, y: 0, values: {} },
    { id: "bars", kind: "bars", x: 900, y: 600, values: {} },
  ],
  wires: [],
};
const scene = sceneOf(BLUEPRINT, aKit);
const at = (x: number, y: number) => ({ screen: { x, y }, world: { x, y }, reach: 14 });

describe("a rectangle a hand drags with Shift held", () => {
  it("takes in what it touches, with what was chosen before it was drawn, and is drawn where the hand has it, whichever way it was dragged", () => {
    const tool = marqueeTool({ world: { x: 320, y: 20 }, chosen: ["bars"] }, scene.within);
    expect(tool.moved(at(-10, 40))).toEqual({ chosen: ["bars", "from", "n"], rectangle: { x: -10, y: 20, width: 330, height: 20 } });
  });

  it("gives back what it took in as it shrinks, never what was chosen before it", () => {
    const tool = marqueeTool({ world: { x: 320, y: 20 }, chosen: ["n"] }, scene.within);
    tool.moved(at(-10, 40));
    expect(tool.moved(at(310, 30)).chosen).toEqual(["n"]);
  });

  it("takes each node by its own size: drawn just beside a dial, narrower than other nodes, it takes nothing", () => {
    const tool = marqueeTool({ world: { x: NODE.dial + 10, y: 0 }, chosen: [] }, scene.within);
    expect(tool.moved(at(NODE.dial + 40, 30)).chosen).toEqual([]);
  });

  it("is no longer drawn once let go, what it took in still chosen", () => {
    const tool = marqueeTool({ world: { x: 0, y: 0 }, chosen: [] }, scene.within);
    tool.moved(at(400, 50));
    expect(tool.released(at(400, 50))).toEqual({ rectangle: null });
  });

  it("stopped where it is, gives back what it took in: the chosen as they were before it was drawn", () => {
    const tool = marqueeTool({ world: { x: 0, y: 0 }, chosen: ["bars"] }, scene.within);
    tool.moved(at(400, 50));
    expect(tool.stopped()).toEqual({ chosen: ["bars"], rectangle: null });
  });
});
