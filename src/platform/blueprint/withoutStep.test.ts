import { describe, expect, it } from "vitest";
import { aKit } from "./aKit";
import type { Blueprint } from "./Blueprint";
import { withoutStep } from "./withoutStep";
import { withStepAfter } from "./withStepAfter";

const CHAIN: Blueprint = {
  nodes: [
    { id: "n", kind: "nights", x: 0, y: 0, values: {} },
    { id: "keep", kind: "keep", x: 316, y: 0, values: { column: "year", is: "at-least", value: 2002 } },
    { id: "bars", kind: "bars", x: 632, y: 0, values: {} },
    { id: "trend", kind: "trend", x: 632, y: 200, values: {} },
    { id: "readout", kind: "readout", x: 948, y: 200, values: {} },
  ],
  wires: [
    { from: { node: "n", pin: "table" }, to: { node: "keep", pin: "table" } },
    { from: { node: "keep", pin: "table" }, to: { node: "bars", pin: "table" } },
    { from: { node: "keep", pin: "table" }, to: { node: "trend", pin: "table" } },
    { from: { node: "trend", pin: "per-ten" }, to: { node: "readout", pin: "value" } },
  ],
};

describe("a step taken out", () => {
  it("joins the chain it stood in again: what read it reads what fed it", () => {
    expect(withoutStep(CHAIN, aKit, "keep")).toEqual({
      nodes: CHAIN.nodes.filter((node) => node.id !== "keep"),
      wires: [
        { from: { node: "n", pin: "table" }, to: { node: "bars", pin: "table" } },
        { from: { node: "n", pin: "table" }, to: { node: "trend", pin: "table" } },
        { from: { node: "trend", pin: "per-ten" }, to: { node: "readout", pin: "value" } },
      ],
    });
  });

  it("gives back the blueprint as it was, put in after an output and taken out again", () => {
    const before: Blueprint = { nodes: CHAIN.nodes.filter((node) => node.id !== "keep"), wires: withoutStep(CHAIN, aKit, "keep").wires };
    const keep = CHAIN.nodes.find((node) => node.id === "keep")!;
    const put = withStepAfter(before, aKit, { node: "n", pin: "table" }, keep);
    expect(withoutStep(put!.blueprint, aKit, "keep")).toEqual(before);
  });

  it("leaves an input it fed with nothing where what fed it does not fit there: a figure read off a trend taken out", () => {
    const without = withoutStep(CHAIN, aKit, "trend");
    expect(without.wires.filter((wire) => wire.to.node === "readout")).toEqual([]);
    expect(without.nodes.map((node) => node.id)).toEqual(["n", "keep", "bars", "readout"]);
  });

  it("feeds what read it from the first of its inputs that was fed what it takes: a join's left", () => {
    const joined: Blueprint = {
      nodes: [
        { id: "n", kind: "nights", x: 0, y: 0, values: {} },
        { id: "m", kind: "nights", x: 0, y: 200, values: {} },
        { id: "join", kind: "join", x: 316, y: 0, values: {} },
        { id: "bars", kind: "bars", x: 632, y: 0, values: {} },
      ],
      wires: [
        { from: { node: "m", pin: "table" }, to: { node: "join", pin: "right" } },
        { from: { node: "n", pin: "table" }, to: { node: "join", pin: "left" } },
        { from: { node: "join", pin: "table" }, to: { node: "bars", pin: "table" } },
      ],
    };
    expect(withoutStep(joined, aKit, "join").wires).toEqual([{ from: { node: "n", pin: "table" }, to: { node: "bars", pin: "table" } }]);
  });

  it("is the blueprint as it was where there is no such step", () => {
    expect(withoutStep(CHAIN, aKit, "gone")).toEqual(CHAIN);
  });
});
