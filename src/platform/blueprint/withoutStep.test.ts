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

  it("hands what read a figure no setting of the step it was worked out by: a trend whose column a dial chooses, taken out, leaves its figure with nothing, not the dial's word", () => {
    const dialled: Blueprint = {
      nodes: [{ id: "of", kind: "dial", x: 316, y: 400, values: { value: "nights" } }, ...CHAIN.nodes],
      wires: [{ from: { node: "of", pin: "value" }, to: { node: "trend", pin: "y" } }, ...CHAIN.wires],
    };
    expect(withoutStep(dialled, aKit, "trend").wires.filter((wire) => wire.to.node === "readout")).toEqual([]);
  });

  it("feeds what read it from the one input that was fed what it takes, though a dial turns another: a filter whose value is set on the board", () => {
    const dialled: Blueprint = {
      nodes: [{ id: "from", kind: "dial", x: -316, y: 0, values: { value: 2002 } }, ...CHAIN.nodes],
      wires: [{ from: { node: "from", pin: "value" }, to: { node: "keep", pin: "value" } }, ...CHAIN.wires],
    };
    expect(withoutStep(dialled, aKit, "keep").wires).toEqual(withoutStep(CHAIN, aKit, "keep").wires);
  });

  /**
   * A join taken out leaves what read it reading neither of the two tables
   * it joined, rather than one of them: a picture of the months at a weather
   * station beside the months at a measuring point, left with the weather
   * alone, would ask for a column of NO2 it no longer has, under a wire no
   * hand drew; left with nothing, it asks where it reads its table from.
   */
  it("leaves what read a join with nothing: which of the tables it joined it would read is not guessed at", () => {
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
    expect(withoutStep(joined, aKit, "join").wires).toEqual([]);
  });

  it("leaves what read it with nothing where what read it is of a kind the kit does not know, as a node whose kind was mistyped in the text, and takes the step out all the same", () => {
    const mistyped: Blueprint = { ...CHAIN, nodes: CHAIN.nodes.map((node) => (node.id === "bars" ? { ...node, kind: "brs" } : node)) };
    expect(withoutStep(mistyped, aKit, "keep").wires).toEqual(withoutStep(CHAIN, aKit, "keep").wires.filter((wire) => wire.to.node !== "bars"));
  });

  it("is the blueprint as it was where there is no such step", () => {
    expect(withoutStep(CHAIN, aKit, "gone")).toEqual(CHAIN);
  });
});
