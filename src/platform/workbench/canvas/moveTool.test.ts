import { describe, expect, it } from "vitest";
import type { Blueprint } from "../../blueprint/Blueprint";
import { moveTool } from "./moveTool";

const BLUEPRINT: Blueprint = {
  nodes: [
    { id: "n", kind: "nights", x: 0, y: 0, values: {} },
    { id: "bars", kind: "bars", x: 400, y: 0, values: {} },
    { id: "trend", kind: "trend", x: 400, y: 300, values: {} },
  ],
  wires: [{ from: { node: "n", pin: "table" }, to: { node: "bars", pin: "table" } }],
};
/** A hand at a point of the blueprint, where the press on a node was at 10, 10. */
const at = (x: number, y: number) => ({ screen: { x, y }, world: { x, y }, reach: 14 });
const places = (blueprint: Blueprint | null | undefined) => blueprint?.nodes.map(({ id, x, y }) => [id, x, y]);

describe("a hand dragging the nodes chosen", () => {
  it("shows them following it, all by the same amount, the rest and every wire as they were", () => {
    const tool = moveTool({ world: { x: 10, y: 10 }, ids: ["n", "bars"], before: BLUEPRINT });
    const shown = tool.moved(at(60, 30)).shown;
    expect(places(shown)).toEqual([
      ["n", 50, 20],
      ["bars", 450, 20],
      ["trend", 400, 300],
    ]);
    expect(shown?.wires).toEqual(BLUEPRINT.wires);
  });

  it("keeps them where the hand lets go, as one step to undo, however many moves it took to get there", () => {
    const tool = moveTool({ world: { x: 10, y: 10 }, ids: ["trend"], before: BLUEPRINT });
    tool.moved(at(30, 30));
    tool.moved(at(70, 50));
    const done = tool.released(at(110.4, 9.6));
    expect(places(done.edit)).toEqual([
      ["n", 0, 0],
      ["bars", 400, 0],
      ["trend", 500, 300],
    ]);
    expect(done.shown, "the step is shown as it stands").toBeUndefined();
  });

  it("moves nothing for a hand that trembles as it presses to choose: two units, along and down together, are a press", () => {
    const tool = moveTool({ world: { x: 10, y: 10 }, ids: ["n"], before: BLUEPRINT });
    expect(tool.moved(at(11, 11))).toEqual({});
    expect(tool.released(at(12, 10))).toEqual({});
    const pulled = moveTool({ world: { x: 10, y: 10 }, ids: ["n"], before: BLUEPRINT });
    expect(places(pulled.moved(at(12, 11)).shown), "three, along and down").toEqual([
      ["n", 2, 1],
      ["bars", 400, 0],
      ["trend", 400, 300],
    ]);
  });

  it("goes on moving them once moved, though the hand comes back within a tremor of where it came down", () => {
    const tool = moveTool({ world: { x: 10, y: 10 }, ids: ["n"], before: BLUEPRINT });
    tool.moved(at(40, 10));
    expect(places(tool.moved(at(11, 10)).shown)).toEqual([
      ["n", 1, 0],
      ["bars", 400, 0],
      ["trend", 400, 300],
    ]);
    expect(places(tool.released(at(11, 10)).edit)).toEqual([
      ["n", 1, 0],
      ["bars", 400, 0],
      ["trend", 400, 300],
    ]);
  });

  it("stopped where it is, shows the blueprint as it stood, writing nothing", () => {
    const tool = moveTool({ world: { x: 10, y: 10 }, ids: ["n"], before: BLUEPRINT });
    tool.moved(at(90, 90));
    expect(tool.stopped()).toEqual({ shown: null });
  });
});
