import { describe, expect, it } from "vitest";
import type { Blueprint } from "../Blueprint";
import { movedBy } from "./movedBy";
import { sameBlueprint } from "./sameBlueprint";
import { withTitle } from "./withTitle";
import { withValue } from "./withValue";
import { withWire } from "./withWire";
import { withoutWires } from "./withoutWires";

const NIGHTS: Blueprint = {
  nodes: [
    { id: "n", kind: "nights", x: 0, y: 0, values: { from: 2010, place: "X4" } },
    { id: "bars", kind: "bars", x: 300, y: 0, title: "Nights a year", values: {} },
    { id: "show", kind: "show-table", x: 300, y: 200, values: {} },
  ],
  wires: [
    { from: { node: "n", pin: "table" }, to: { node: "bars", pin: "table" } },
    { from: { node: "n", pin: "table" }, to: { node: "show", pin: "table" } },
  ],
};

describe("whether two blueprints are one", () => {
  it("is one when every node stands where it stood, called and written as it was, and every wire runs where it ran, though each is another object, written in another order", () => {
    const again: Blueprint = {
      nodes: NIGHTS.nodes.map((node) => ({ ...node, values: Object.fromEntries(Object.entries(node.values).reverse()) })),
      wires: [...NIGHTS.wires].reverse().map((wire) => ({ from: { ...wire.from }, to: { ...wire.to } })),
    };
    expect(sameBlueprint(NIGHTS, again)).toBe(true);
    expect(sameBlueprint(NIGHTS, withValue(NIGHTS, "n", "from", 2010)), "a value written again as it was").toBe(true);
  });

  it("is another when a node is moved, a value is written, rubbed out or added, or a node is called something else", () => {
    expect(sameBlueprint(NIGHTS, movedBy(NIGHTS, ["bars"], 0, 1)), "moved").toBe(false);
    expect(sameBlueprint(NIGHTS, withValue(NIGHTS, "n", "from", 2011)), "written").toBe(false);
    expect(sameBlueprint(NIGHTS, withValue(NIGHTS, "n", "from", "2010")), "a number written as words").toBe(false);
    expect(sameBlueprint(NIGHTS, withValue(NIGHTS, "n", "from", undefined)), "rubbed out").toBe(false);
    expect(sameBlueprint(NIGHTS, withValue(NIGHTS, "bars", "x", "year")), "added").toBe(false);
    expect(sameBlueprint(NIGHTS, withTitle(NIGHTS, "bars", "Hot nights")), "renamed").toBe(false);
    expect(sameBlueprint(NIGHTS, withTitle(NIGHTS, "bars", undefined)), "called by its kind again").toBe(false);
  });

  it("is another when a wire is drawn, taken away or runs elsewhere, or when a node is added, taken away, or comes in another order, as its text does", () => {
    expect(sameBlueprint(NIGHTS, withoutWires(NIGHTS, { node: "show", pin: "table" }, "input")), "a wire taken away").toBe(false);
    const elsewhere = { ...NIGHTS, wires: [NIGHTS.wires[0]!, { from: { node: "n", pin: "table" }, to: { node: "show", pin: "rows" } }] };
    expect(sameBlueprint(NIGHTS, elsewhere), "a wire into another input").toBe(false);
    expect(sameBlueprint(withoutWires(NIGHTS, { node: "show", pin: "table" }, "input"), NIGHTS), "a wire drawn").toBe(false);
    expect(sameBlueprint(NIGHTS, withWire(NIGHTS, { from: { node: "bars", pin: "table" }, to: { node: "show", pin: "table" } })), "a wire from another output").toBe(false);
    expect(sameBlueprint(NIGHTS, { ...NIGHTS, nodes: NIGHTS.nodes.slice(0, 2) }), "a node taken away").toBe(false);
    expect(sameBlueprint(NIGHTS, { ...NIGHTS, nodes: [NIGHTS.nodes[1]!, NIGHTS.nodes[0]!, NIGHTS.nodes[2]!] }), "in another order").toBe(false);
    expect(sameBlueprint(NIGHTS, { ...NIGHTS, nodes: NIGHTS.nodes.map((node) => (node.id === "show" ? { ...node, kind: "bars" } : node)) }), "another kind").toBe(false);
  });
});
