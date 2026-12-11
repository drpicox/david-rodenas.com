import { describe, expect, it } from "vitest";
import { panTool } from "./panTool";

/** A hand at a point of the screen: where it is on the blueprint is no matter to the view it moves. */
const at = (x: number, y: number) => ({ screen: { x, y }, world: { x: 0, y: 0 }, reach: 14 });

describe("a hand dragging the empty space of the canvas", () => {
  it("moves the view with it, from where the view looked as the press came down", () => {
    const tool = panTool({ screen: { x: 100, y: 100 }, look: { x: -40, y: 20 } });
    expect(tool.moved(at(130, 90)).look).toEqual({ x: -10, y: 10 });
    expect(tool.moved(at(90, 160)).look, "from where it came down, not from where it moved last").toEqual({ x: -50, y: 80 });
  });

  it("lets go of what is chosen at a press that does not move, as a press on nothing does; one that moves, or trembled past three pixels on its way, keeps it", () => {
    const still = panTool({ screen: { x: 100, y: 100 }, look: { x: 0, y: 0 } });
    still.moved(at(102, 102));
    expect(still.released(at(102, 102)).chosen, "a tremor").toEqual([]);
    const three = panTool({ screen: { x: 100, y: 100 }, look: { x: 0, y: 0 } });
    three.moved(at(103, 100));
    expect(three.released(at(103, 100)).chosen, "three pixels, still a tremor").toEqual([]);
    const dragged = panTool({ screen: { x: 100, y: 100 }, look: { x: 0, y: 0 } });
    dragged.moved(at(104, 100));
    dragged.moved(at(100, 100));
    expect(dragged.released(at(100, 100)).chosen, "brought back where it came down").toBeUndefined();
  });

  it("gives back nothing when it is stopped where it is: the view stays where the hand left it", () => {
    const tool = panTool({ screen: { x: 0, y: 0 }, look: { x: 0, y: 0 } });
    tool.moved(at(50, 50));
    expect(tool.stopped()).toEqual({});
  });
});
