import { describe, expect, it } from "vitest";
import { aKit } from "../blueprint/aKit";
import { NODE } from "../blueprint/NODE";
import { nodeShapeOf } from "../blueprint/nodeShapeOf";
import { linkCodeOf } from "./linkCodeOf";
import { pinAt } from "./pinAt";
import { sceneOf } from "./sceneOf";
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
