import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Blueprint, Wire } from "../../blueprint/Blueprint";
import { wirePath } from "../../blueprint/layout/wirePath";
import { plusesOf } from "./plusesOf";
import { sceneOf } from "./sceneOf";

/** A dial turning where a source starts, the source's table read by bars and by a trend, and a figure read off the trend. */
const BLUEPRINT: Blueprint = {
  nodes: [
    { id: "from", kind: "dial", x: 0, y: 0, values: { value: 2010 } },
    { id: "n", kind: "nights", x: 300, y: 40, values: {} },
    { id: "bars", kind: "bars", x: 640, y: 10, values: {} },
    { id: "trend", kind: "trend", x: 640, y: 260, values: {} },
    { id: "readout", kind: "readout", x: 980, y: 300, values: {} },
  ],
  wires: [
    { from: { node: "from", pin: "value" }, to: { node: "n", pin: "from" } },
    { from: { node: "n", pin: "table" }, to: { node: "bars", pin: "table" } },
    { from: { node: "n", pin: "table" }, to: { node: "trend", pin: "table" } },
    { from: { node: "trend", pin: "per-ten" }, to: { node: "readout", pin: "value" } },
  ],
};
const { wires } = sceneOf(BLUEPRINT, aKit);
const into = (node: string): Wire => BLUEPRINT.wires.find((wire) => wire.to.node === node)!;
/** What a step can be put after, as the bench says: anything that gives something, but a dial, which a hand wires into what it turns. */
const followable = (id: string) => id !== "from";
const NOTHING = { chosen: null, wire: null, pointed: null };
/** The wires the ＋s stand on, by the node each goes into. */
const onto = (asked: Parameters<typeof plusesOf>[1]) => plusesOf(wires, asked, followable).map((plus) => plus.wire.to.node);

/** Where a wire is drawn halfway along it: the curve of its path at its middle. */
function halfway(from: { x: number; y: number }, to: { x: number; y: number }) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = (wirePath(from, to).match(/-?[\d.]+/g) ?? []).map(Number) as [number, number, number, number, number, number, number, number];
  return { x: (x0 + 3 * x1 + 3 * x2 + x3) / 8, y: (y0 + 3 * y1 + 3 * y2 + y3) / 8 };
}

describe("the ＋s on the wires of a canvas, where a step can be put in", () => {
  it("stands one on every wire out of the one node chosen, and none on the wires into it", () => {
    expect(onto({ ...NOTHING, chosen: "n" })).toEqual(["bars", "trend"]);
    expect(onto({ ...NOTHING, chosen: "trend" })).toEqual(["readout"]);
    expect(onto({ ...NOTHING, chosen: "bars" }), "a picture, which gives nothing").toEqual([]);
  });

  it("stands each halfway along its wire as the wire is drawn, in the blueprint's own units", () => {
    for (const { wire, at } of plusesOf(wires, { ...NOTHING, chosen: "n" }, followable)) {
      const drawn = wires.find((each) => each.wire === wire)!;
      const middle = halfway(drawn.from, drawn.to);
      expect([at.x, at.y].map((value) => Math.round(value)), wire.to.node).toEqual([middle.x, middle.y].map((value) => Math.round(value)));
    }
  });

  it("stands one on the wire chosen and on the wire under the pointer, once each, however many ways it is asked for", () => {
    expect(onto({ ...NOTHING, wire: into("readout") })).toEqual(["readout"]);
    expect(onto({ ...NOTHING, pointed: into("bars") })).toEqual(["bars"]);
    expect(onto({ chosen: "n", wire: into("bars"), pointed: into("bars") })).toEqual(["bars", "trend"]);
    expect(onto({ chosen: null, wire: into("readout"), pointed: into("bars") })).toEqual(["bars", "readout"]);
  });

  it("stands none on a wire out of what nothing can come after, a dial, however it is asked for; nor where nothing is", () => {
    expect([onto({ ...NOTHING, chosen: "from" }), onto({ ...NOTHING, wire: into("n") }), onto({ ...NOTHING, pointed: into("n") }), onto(NOTHING)]).toEqual([[], [], [], []]);
  });
});
