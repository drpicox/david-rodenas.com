import { describe, expect, it } from "vitest";
import { aKit } from "../aKit";
import type { Blueprint } from "../Blueprint";
import { coreNodes } from "../coreNodes";
import { coreTypes } from "../coreTypes";
import { kitOf } from "../kitOf";
import type { NodeKind } from "../NodeKind";
import type { PinType } from "../PinType";
import type { Table } from "../Table";
import { withoutStep } from "./withoutStep";
import { withStepAfter } from "./withStepAfter";

/** A graph made up for a test, which becomes the table of its files wherever a table is taken, as the graph of the site's source does. */
const FILES: Table = { columns: [{ name: "file", kind: "text", key: true }, { name: "lines", kind: "number" }], rows: [{ file: "a.ts", lines: 3 }], credits: [] };
const graphType: PinType = { name: "graph", label: "a graph", colour: "--bp-graph", describe: () => "a graph", becomes: { table: (value) => value } };
const sourceNode: NodeKind = { name: "source", title: "The source", role: "source", shelf: "Test", summary: "a graph made up for a test", inputs: [], outputs: [{ name: "graph", label: "graph", type: "graph" }], run: () => ({ outputs: { graph: FILES } }) };
const GRAPHS = kitOf([...coreNodes, sourceNode], [...coreTypes, graphType]);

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

  /**
   * What the review of Delete found on the page's blueprints of the site's
   * source: a sort handed the graph of the files, which it reads as the
   * table of them, taken out, left the table after it with nothing, where a
   * sort handed a table joins the chain again.
   */
  it("joins the chain where what fed the step becomes what read it takes: a sort of a graph, read as the table of its files, taken out leaves what read it reading the graph", () => {
    const sorted: Blueprint = {
      nodes: [
        { id: "source", kind: "source", x: 0, y: 0, values: {} },
        { id: "sorted", kind: "sort", x: 316, y: 0, values: { by: "lines" } },
        { id: "shown", kind: "show-table", x: 632, y: 0, values: {} },
      ],
      wires: [
        { from: { node: "source", pin: "graph" }, to: { node: "sorted", pin: "table" } },
        { from: { node: "sorted", pin: "table" }, to: { node: "shown", pin: "table" } },
      ],
    };
    expect(withoutStep(sorted, GRAPHS, "sorted").wires).toEqual([{ from: { node: "source", pin: "graph" }, to: { node: "shown", pin: "table" } }]);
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

  it("joins the chain all the same where the step taken out is of a kind the kit does not know, as one whose kind was mistyped in the text: what read it reads what fed it", () => {
    const mistyped: Blueprint = { ...CHAIN, nodes: CHAIN.nodes.map((node) => (node.id === "keep" ? { ...node, kind: "kep" } : node)) };
    expect(withoutStep(mistyped, aKit, "keep").wires).toEqual(withoutStep(CHAIN, aKit, "keep").wires);
  });

  it("is the blueprint as it was where there is no such step", () => {
    expect(withoutStep(CHAIN, aKit, "gone")).toEqual(CHAIN);
  });
});
