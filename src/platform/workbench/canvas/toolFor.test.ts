import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Blueprint } from "../../blueprint/Blueprint";
import { sceneOf } from "./sceneOf";
import { type Press, toolFor } from "./toolFor";

const BLUEPRINT: Blueprint = {
  nodes: [
    { id: "n", kind: "nights", x: 0, y: 0, values: {} },
    { id: "bars", kind: "bars", x: 400, y: 0, values: {} },
    { id: "trend", kind: "trend", x: 400, y: 300, values: {} },
  ],
  wires: [
    { from: { node: "n", pin: "table" }, to: { node: "bars", pin: "table" } },
    { from: { node: "n", pin: "table" }, to: { node: "trend", pin: "table" } },
  ],
};
const scene = sceneOf(BLUEPRINT, aKit);
/** A press at a point of the blueprint and of the screen, 10, 10 unless it says, the view looking from where it starts. */
const press = (on: Press["on"], shift = false, at = { x: 10, y: 10 }): Press => ({ on, shift, screen: at, world: at, look: { x: 0, y: 0 } });
const standing = (...chosen: string[]) => ({ blueprint: BLUEPRINT, scene, chosen: new Set(chosen) });
const hand = (x: number, y: number) => ({ screen: { x, y }, world: { x, y }, reach: 14 });
/** Where the nodes stand once the hand that pressed has moved 100 along. */
const dragged = (begun: ReturnType<typeof toolFor>) => begun.tool?.moved(hand(110, 10)).shown?.nodes.filter((node) => node.x !== BLUEPRINT.nodes.find((each) => each.id === node.id)?.x).map((node) => node.id);

describe("what a press on the canvas begins", () => {
  it("chooses a node pressed that was not chosen, alone, and drags it", () => {
    const begun = toolFor(press({ node: "trend" }), standing("n", "bars"));
    expect([begun.chosen, begun.wire, dragged(begun)]).toEqual([["trend"], null, ["trend"]]);
  });

  it("drags every node chosen, by any of them pressed", () => {
    const begun = toolFor(press({ node: "bars" }), standing("n", "bars"));
    expect([begun.chosen, dragged(begun)]).toEqual([
      ["n", "bars"],
      ["n", "bars"],
    ]);
  });

  it("adds a node pressed with Shift to what is chosen, or takes it out of it, dragging what is chosen then", () => {
    const added = toolFor(press({ node: "trend" }, true), standing("n"));
    expect([added.chosen, dragged(added)]).toEqual([
      ["n", "trend"],
      ["n", "trend"],
    ]);
    const taken = toolFor(press({ node: "n" }, true), standing("n", "trend"));
    expect([taken.chosen, dragged(taken)]).toEqual([["trend"], ["trend"]]);
  });

  it("chooses a wire pressed, by the input it goes into, letting go of the nodes chosen, and drags nothing", () => {
    const begun = toolFor(press({ wire: { node: "trend", pin: "table" } }), standing("n"));
    expect([begun.chosen, begun.wire, begun.tool]).toEqual([[], BLUEPRINT.wires[1], null]);
  });

  it("chooses, of two wires into one node, the one into the input pressed", () => {
    const blueprint: Blueprint = {
      nodes: [
        { id: "since", kind: "dial", x: 0, y: 0, values: { value: 2010 } },
        { id: "place", kind: "dial", x: 0, y: 200, values: { value: "X4" } },
        { id: "n", kind: "nights", x: 300, y: 0, values: {} },
      ],
      wires: [
        { from: { node: "since", pin: "value" }, to: { node: "n", pin: "from" } },
        { from: { node: "place", pin: "value" }, to: { node: "n", pin: "place" } },
      ],
    };
    const begun = toolFor(press({ wire: { node: "n", pin: "place" } }), { blueprint, scene: sceneOf(blueprint, aKit), chosen: new Set<string>() });
    expect(begun.wire).toEqual(blueprint.wires[1]);
  });

  it("chooses no wire where none goes into the input pressed, one taken away meanwhile", () => {
    expect(toolFor(press({ wire: { node: "n", pin: "from" } }), standing()).wire).toBeNull();
  });

  it("moves the view about from a press on nothing, keeping what is chosen while the hand moves it", () => {
    const begun = toolFor(press(null), standing("n"));
    expect([begun.chosen, begun.wire, begun.tool?.moved(hand(60, 30)).look]).toEqual([["n"], null, { x: 50, y: 20 }]);
  });

  it("draws a rectangle from a press on nothing with Shift, which keeps what was chosen and takes in what it touches", () => {
    const begun = toolFor(press(null, true, { x: 390, y: 290 }), standing("bars"));
    expect([begun.chosen, begun.tool?.moved(hand(450, 320)).chosen]).toEqual([["bars"], ["bars", "trend"]]);
  });

  it("lets go of a wire chosen at any press but one on a wire", () => {
    for (const on of [{ node: "n" }, null]) expect(toolFor(press(on), standing()).wire).toBeNull();
  });
});
