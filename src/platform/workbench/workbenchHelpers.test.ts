import { describe, expect, it } from "vitest";
import { aKit } from "../blueprint/aKit";
import { NODE } from "../blueprint/layout/NODE";
import { nodeShapeOf } from "../blueprint/layout/nodeShapeOf";
import { linkCodeOf } from "./linkCodeOf";
import { pinAt } from "./canvas/pinAt";
import { sceneOf } from "./canvas/sceneOf";
import { textOfLinkCode } from "./textOfLinkCode";

describe("the pin under a point", () => {
  const scene = sceneOf({ nodes: [{ id: "n", kind: "nights", x: 100, y: 100, values: {} }], wires: [] }, aKit);
  const shape = nodeShapeOf(aKit.kinds.get("nights"));

  it("is the nearest within reach, input or output", () => {
    const out = shape.outputs.get("table")!;
    expect(pinAt(scene, { x: 100 + out.x + 5, y: 100 + out.y - 3 })).toEqual({ node: "n", pin: "table", side: "output" });
    const input = shape.inputs.get("place")!;
    expect(pinAt(scene, { x: 100 + input.x, y: 100 + input.y })).toEqual({ node: "n", pin: "place", side: "input" });
  });

  it("is none, out of reach", () => {
    expect(pinAt(scene, { x: 100 + NODE.width / 2, y: 100 + 60 })).toBeNull();
  });

  it("is the nearest of the pins asked about, where a nearer one is not among them", () => {
    const out = shape.outputs.get("table")!;
    const input = shape.inputs.get("from")!;
    const between = { x: 100 + input.x + 4, y: 100 + input.y };
    expect(pinAt(scene, between, 300), "any").toEqual({ node: "n", pin: "from", side: "input" });
    expect(pinAt(scene, between, 300, (pin) => pin.side === "output"), "an output").toEqual({ node: "n", pin: "table", side: "output" });
    expect(pinAt(scene, { x: 100 + out.x, y: 100 + out.y }, 14, (pin) => pin.side === "input"), "an input, none within reach").toBeNull();
  });
});

describe("a blueprint in a link", () => {
  it("comes back out as it went in, whatever letters it has, in letters a URL keeps as they are", () => {
    const text = 'heat = weather-months "Calor à l\'Observatori" station: D5\nbars table: heat → µg/m³';
    const code = linkCodeOf(text);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(textOfLinkCode(code)).toBe(text);
  });

  it("is nothing when the link carries something else", () => {
    expect(textOfLinkCode("%%%")).toBeNull();
    expect(textOfLinkCode("_w")).toBeNull();
  });
});
