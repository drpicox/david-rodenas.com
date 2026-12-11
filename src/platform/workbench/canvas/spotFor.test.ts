import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Blueprint } from "../../blueprint/Blueprint";
import { NODE } from "../../blueprint/layout/NODE";
import { nodeShapeOf } from "../../blueprint/layout/nodeShapeOf";
import { sceneOf } from "./sceneOf";
import { spotFor } from "./spotFor";

const shape = (kind: string) => nodeShapeOf(aKit.kinds.get(kind));
const [bars, dial, join, nights] = [shape("bars"), shape("dial"), shape("join"), shape("nights")];
/** A source, and another standing apart further down. */
const TWO: Blueprint = {
  nodes: [
    { id: "n", kind: "nights", x: 300, y: 40, values: {} },
    { id: "m", kind: "nights", x: 100, y: 400, values: {} },
  ],
  wires: [],
};
const scene = sceneOf(TWO, aKit);
const pin = (node: string, name: string, side: "input" | "output") => scene.pin(node, name, side)!;

describe("where a node about to be added stands", () => {
  it("after what feeds it: a column to its right, the wire from it running level", () => {
    const spot = spotFor(scene, { after: [{ node: "n", pin: "table" }], into: "table" }, bars);
    expect(spot.x).toBe(300 + NODE.width + 80);
    expect(spot.y + bars.inputs.get("table")!.y).toBe(pin("n", "table", "output").y);
  });

  it("after two it joins: to the right of the furthest, level with the one it follows", () => {
    const spot = spotFor(
      scene,
      {
        after: [
          { node: "m", pin: "table" },
          { node: "n", pin: "table" },
        ],
        into: "left",
      },
      join,
    );
    expect(spot.x).toBe(300 + NODE.width + 80);
    expect(spot.y + join.inputs.get("left")!.y).toBe(pin("m", "table", "output").y);
  });

  it("before the input it feeds, as a dial does: to its left, its wire running level", () => {
    const spot = spotFor(scene, { before: { node: "n", pin: "from" }, out: "value" }, dial);
    expect(spot).toEqual({ x: 300 - NODE.dial - 48, y: pin("n", "from", "input").y - dial.outputs.get("value")!.y });
  });

  it("where a hand let a wire out of an output go: the wire's end there, but never to the left of what feeds it", () => {
    expect(spotFor(scene, { after: [{ node: "n", pin: "table" }], into: "table", at: { x: 700, y: 300 } }, bars)).toEqual({ x: 700, y: 300 - bars.inputs.get("table")!.y });
    expect(spotFor(scene, { after: [{ node: "n", pin: "table" }], into: "table", at: { x: 80, y: 300 } }, bars).x).toBe(300 + NODE.width + 48);
  });

  it("where a hand let a wire out of an input go: its output's end there, but never to the right of what it feeds", () => {
    expect(spotFor(scene, { before: { node: "n", pin: "from" }, out: "value", at: { x: 250, y: 200 } }, dial)).toEqual({ x: 250 - NODE.dial, y: 200 - dial.outputs.get("value")!.y });
    expect(spotFor(scene, { before: { node: "n", pin: "from" }, out: "value", at: { x: 900, y: 200 } }, dial).x).toBe(300 - 48 - NODE.dial);
  });

  it("where a hand asked, its title under the pointer", () => {
    expect(spotFor(scene, { at: { x: 900, y: 60 } }, nights)).toEqual({ x: 900, y: 60 - NODE.header / 2 });
  });

  /** A note added with a node chosen is about that node: the review of the notes found one standing wherever the menu was, far from it. */
  it("under a node it is about, as a note added with that node chosen is: from its left edge, a row of a node below it; where it is not there, where a hand asked", () => {
    const note = shape("note");
    const box = scene.around(["n"])!;
    expect(spotFor(scene, { below: "n", at: { x: 900, y: 60 } }, note)).toEqual({ x: 300, y: box.y + box.height + NODE.row });
    expect(spotFor(scene, { below: "gone", at: { x: 900, y: 60 } }, note)).toEqual({ x: 900, y: 60 - NODE.header / 2 });
  });

  it("never on another node: down its column, or up, to the nearest place with room", () => {
    const crowded = sceneOf({ nodes: [...TWO.nodes, { id: "there", kind: "nights", x: 300 + NODE.width + 80, y: 30, values: {} }], wires: [] }, aKit);
    const spot = spotFor(crowded, { after: [{ node: "n", pin: "table" }], into: "table" }, bars);
    expect(spot.x).toBe(300 + NODE.width + 80);
    expect(crowded.within({ x: spot.x, y: spot.y, width: bars.width, height: bars.height })).toEqual([]);
    expect(spotFor(crowded, { at: { x: 320, y: 50 } }, nights)).not.toEqual({ x: 320, y: 50 - NODE.header / 2 });
  });
});
