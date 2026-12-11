import { describe, expect, it } from "vitest";
import { aKit } from "../aKit";
import type { Blueprint } from "../Blueprint";
import { coreTypes } from "../coreTypes";
import { kitOf } from "../kitOf";
import type { NodeKind } from "../NodeKind";
import { parseBlueprint } from "./parseBlueprint";
import { printBlueprint } from "./printBlueprint";

const kind = (name: string, inputs: NodeKind["inputs"], outputs: NodeKind["outputs"]): NodeKind => ({ name, title: name, role: "step", shelf: "Test", summary: "", inputs, outputs, run: () => ({}) });

const kit = kitOf(
  [
    kind("weather-months", [{ name: "station", label: "station", type: "text" }], [{ name: "table", label: "table", type: "table" }]),
    kind("join", [{ name: "left", label: "left", type: "table" }, { name: "right", label: "right", type: "table" }, { name: "on", label: "on", type: "text", optional: true }], [{ name: "table", label: "table", type: "table" }]),
    kind("trend", [{ name: "table", label: "table", type: "table" }], [{ name: "slope", label: "slope", type: "number" }, { name: "per-ten", label: "per ten", type: "number" }]),
    kind("readout", [{ name: "value", label: "value", type: "number" }, { name: "faded", label: "faded", type: "flag", optional: true }], []),
    kind("dial", [{ name: "value", label: "value", type: "value" }], [{ name: "value", label: "value", type: "value" }]),
    kind("bars", [{ name: "y", label: "height", type: "text", optional: true, editor: { kind: "column", of: "table" } }], []),
  ],
  coreTypes,
);

const blueprint: Blueprint = {
  nodes: [
    { id: "where", kind: "dial", x: 0, y: 0, title: "Station", values: { value: "08019058" } },
    { id: "heat", kind: "weather-months", x: 40.4, y: 80, values: {} },
    { id: "both", kind: "join", x: 300, y: 80, values: { on: "year month" } },
    { id: "fit", kind: "trend", x: 560, y: 80, title: 'The "trend"\nof it', values: {} },
    { id: "readout", kind: "readout", x: 800, y: 80, values: { faded: true } },
  ],
  wires: [
    { from: { node: "where", pin: "value" }, to: { node: "heat", pin: "station" } },
    { from: { node: "heat", pin: "table" }, to: { node: "both", pin: "left" } },
    { from: { node: "heat", pin: "table" }, to: { node: "both", pin: "right" } },
    { from: { node: "both", pin: "table" }, to: { node: "fit", pin: "table" } },
    { from: { node: "fit", pin: "per-ten" }, to: { node: "readout", pin: "value" } },
  ],
};

describe("a blueprint written as text", () => {
  it("writes one node a line, named only where a wire needs the name, its inputs in the order its kind has them", () => {
    expect(printBlueprint(blueprint, kit).split("\n")).toEqual([
      'where = dial "Station" value: "08019058" @ 0 0',
      "heat = weather-months station: where @ 40 80",
      'both = join left: heat right: heat on: "year month" @ 300 80',
      'fit = trend "The \\"trend\\"\\nof it" table: both @ 560 80',
      "readout value: fit.per-ten faded: yes @ 800 80",
    ]);
  });

  it("leaves out where nodes stand, when asked, for text a person writes", () => {
    expect(printBlueprint(blueprint, kit, { positions: false }).split("\n")[1]).toBe("heat = weather-months station: where");
  });

  it("reads back as the blueprint it was written from", () => {
    const read = parseBlueprint(printBlueprint(blueprint, kit), kit);
    expect(read.problems).toEqual([]);
    expect(read.blueprint).toEqual({ ...blueprint, nodes: blueprint.nodes.map((node) => ({ ...node, x: Math.round(node.x) })) });
  });

  /** What a link carries, and what a browser keeps of a reader's version: read back, each node is called what it was, so that what a bench holds of one by its name — where a hand put it, what was typed into its text — is still its own. */
  it("names, when every name is to be kept, each node that would be read back under another, and no other: one of a kind another was taken out of, one called something else", () => {
    const taken: Blueprint = {
      nodes: [
        { id: "where", kind: "dial", x: 0, y: 0, values: { value: "08019058" } },
        { id: "heat", kind: "weather-months", x: 0, y: 0, values: {} },
        { id: "bars-2", kind: "bars", x: 0, y: 0, values: {} },
        { id: "high", kind: "readout", x: 0, y: 0, values: { value: 2 } },
        { id: "readout", kind: "readout", x: 0, y: 0, values: { value: 1 } },
      ],
      wires: [{ from: { node: "where", pin: "value" }, to: { node: "heat", pin: "station" } }],
    };
    const text = printBlueprint(taken, kit, { positions: false, names: "kept" });
    expect(text.split("\n")).toEqual(['where = dial value: "08019058"', "heat = weather-months station: where", "bars-2 = bars", "high = readout value: 2", "readout value: 1"]);
    expect(parseBlueprint(text, kit).blueprint.nodes.map((node) => node.id)).toEqual(taken.nodes.map((node) => node.id));
  });

  it("names, when every name is to be kept, only what has to be: one named, what is written after it may read back as itself", () => {
    const swapped: Blueprint = { nodes: [{ id: "bars-2", kind: "bars", x: 0, y: 0, values: {} }, { id: "bars", kind: "bars", x: 0, y: 0, values: {} }], wires: [] };
    expect(printBlueprint(swapped, kit, { positions: false, names: "kept" })).toBe("bars-2 = bars\nbars");
  });

  /** The text a reader writes in at a bench: a line they write among its lines, as a line is written on a page, without a name, is read under a name of its own, and calls no other node by another. */
  it("names every node, when asked, so that a line written among them, given no name, renames none", () => {
    const lines = printBlueprint(blueprint, kit, { positions: false, names: "all" }).split("\n");
    expect(lines.map((line) => line.split(" = ")[0])).toEqual(["where", "heat", "both", "fit", "readout"]);
    const written = [...lines.slice(0, 4), "readout value: 7", ...lines.slice(4)].join("\n");
    expect(parseBlueprint(written, kit).blueprint.nodes.map((node) => node.id)).toEqual(["where", "heat", "both", "fit", "readout-2", "readout"]);
  });

  it("quotes a word that would otherwise be read as a wire, or as something else", () => {
    const named: Blueprint = { nodes: [{ id: "heat", kind: "weather-months", x: 0, y: 0, values: { station: "both" } }, { id: "both", kind: "join", x: 0, y: 0, values: { on: "a:b" } }], wires: [] };
    expect(printBlueprint(named, kit, { positions: false })).toBe('weather-months station: "both"\njoin on: "a:b"');
  });

  it("names the output of a wire into an input that names a column, which a bare name would be read as", () => {
    const wired: Blueprint = { nodes: [{ id: "warm", kind: "dial", x: 0, y: 0, values: { value: "tx" } }, { id: "bars", kind: "bars", x: 0, y: 0, values: {} }], wires: [{ from: { node: "warm", pin: "value" }, to: { node: "bars", pin: "y" } }] };
    const text = printBlueprint(wired, kit, { positions: false });
    expect(text).toBe("warm = dial value: tx\nbars y: warm.value");
    expect(parseBlueprint(text, kit).blueprint.wires).toEqual(wired.wires);
  });

  it("writes a node of a kind there is none of as it was read", () => {
    const strange: Blueprint = { nodes: [{ id: "teleport", kind: "teleport", x: 0, y: 0, values: { to: "mars" } }], wires: [] };
    expect(printBlueprint(strange, kit, { positions: false })).toBe("teleport to: mars");
  });

  /** Words a reader writes on the blueprint are inputs like any other: kept in its text, and so in a link, and in what this browser keeps of it. */
  it("writes a reader's own words, a picture's caption and a note of several lines, as they were written, and reads them back so", () => {
    const words: Blueprint = {
      nodes: [
        { id: "n", kind: "nights", x: 0, y: 0, values: {} },
        { id: "bars", kind: "bars", x: 0, y: 0, values: { caption: 'Faint: a year not "measured" whole.' } },
        { id: "tip", kind: "note", x: 0, y: 0, values: { text: "Turn the station.\nThe line: the whole years." } },
      ],
      wires: [{ from: { node: "n", pin: "table" }, to: { node: "bars", pin: "table" } }],
    };
    const text = printBlueprint(words, aKit, { positions: false });
    expect(text).toBe('n = nights\nbars table: n caption: "Faint: a year not \\"measured\\" whole."\nnote text: "Turn the station.\\nThe line: the whole years."');
    const read = parseBlueprint(text, aKit);
    expect([read.problems, read.blueprint.nodes.map((node) => node.values)]).toEqual([[], words.nodes.map((node) => node.values)]);
  });
});
