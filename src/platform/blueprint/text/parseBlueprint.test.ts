import { describe, expect, it } from "vitest";
import { coreTypes } from "../coreTypes";
import { kitOf } from "../kitOf";
import { literalAs } from "../run/literalAs";
import type { NodeKind } from "../NodeKind";
import { parseBlueprint } from "./parseBlueprint";
import type { Problem } from "./statementsOf";
import { unreadSaid } from "./unreadSaid";

/** What could not be read, by line, as the canvas says it. */
const said = (problems: readonly Problem[]) => problems.map(({ line, unread }) => ({ line, message: unreadSaid(unread) }));

const kind = (name: string, inputs: NodeKind["inputs"], outputs: NodeKind["outputs"]): NodeKind => ({ name, title: name, role: "step", shelf: "Test", summary: "", inputs, outputs, run: () => ({}) });

const kit = kitOf(
  [
    kind("weather-months", [{ name: "station", label: "station", type: "text", initial: "WU" }], [{ name: "table", label: "table", type: "table" }]),
    kind("no2-months", [{ name: "station", label: "station", type: "text" }, { name: "weekends", label: "weekends", type: "flag", initial: false }], [{ name: "table", label: "table", type: "table" }]),
    kind("join", [{ name: "left", label: "left", type: "table" }, { name: "right", label: "right", type: "table" }, { name: "on", label: "on", type: "text", optional: true }], [{ name: "table", label: "table", type: "table" }]),
    kind("trend", [{ name: "table", label: "table", type: "table" }, { name: "x", label: "x", type: "text" }], [{ name: "slope", label: "slope", type: "number" }, { name: "per-ten", label: "per ten", type: "number" }]),
    kind("readout", [{ name: "value", label: "value", type: "number" }, { name: "digits", label: "digits", type: "number", initial: 2 }], []),
    kind("dial", [{ name: "value", label: "value", type: "value" }], [{ name: "value", label: "value", type: "value" }]),
    kind(
      "bars",
      [
        { name: "table", label: "table", type: "table" },
        { name: "y", label: "height", type: "text", optional: true, editor: { kind: "column", of: "table" } },
        { name: "about", label: "about", type: "text", optional: true, editor: { kind: "text" } },
      ],
      [],
    ),
  ],
  coreTypes,
);

describe("a blueprint read from its text", () => {
  it("makes a node of each line, named, of a kind, with what is written on it", () => {
    const { blueprint, problems } = parseBlueprint('heat = weather-months "Heat at the Fabra" station: D5', kit);
    expect(problems).toEqual([]);
    expect(blueprint.nodes).toEqual([{ id: "heat", kind: "weather-months", x: 0, y: 0, title: "Heat at the Fabra", values: { station: "D5" } }]);
  });

  it("wires an input to the node a value names, to its first output or to the one named after a dot", () => {
    const { blueprint } = parseBlueprint(["heat = weather-months", "air = no2-months station: 08019058", "both = join left: heat right: air", "fit = trend table: both x: tx", "readout value: fit.per-ten"].join("\n"), kit);
    expect(blueprint.wires).toEqual([
      { from: { node: "heat", pin: "table" }, to: { node: "both", pin: "left" } },
      { from: { node: "air", pin: "table" }, to: { node: "both", pin: "right" } },
      { from: { node: "both", pin: "table" }, to: { node: "fit", pin: "table" } },
      { from: { node: "fit", pin: "per-ten" }, to: { node: "readout", pin: "value" } },
    ]);
  });

  it("reads a value that names a node as words, when what that node gives could not go into the input", () => {
    const { blueprint } = parseBlueprint(["tx = weather-months", "fit = trend table: tx x: tx"].join("\n"), kit);
    expect(blueprint.wires).toEqual([{ from: { node: "tx", pin: "table" }, to: { node: "fit", pin: "table" } }]);
    expect(blueprint.nodes[1]?.values).toEqual({ x: "tx" });
  });

  it("reads a word as words where an input names a column, or holds words of its own, though a node is called so; a wire there names its output after a dot", () => {
    const { blueprint } = parseBlueprint(["warm = dial value: tx", "heat = weather-months", "bars table: heat y: warm about: heat", "bars table: heat y: warm.value"].join("\n"), kit);
    expect(blueprint.nodes[2]?.values).toEqual({ y: "warm", about: "heat" });
    expect(blueprint.wires).toEqual([
      { from: { node: "heat", pin: "table" }, to: { node: "bars", pin: "table" } },
      { from: { node: "heat", pin: "table" }, to: { node: "bars-2", pin: "table" } },
      { from: { node: "warm", pin: "value" }, to: { node: "bars-2", pin: "y" } },
    ]);
  });

  /** A node wired into itself would wait for what it gives before it could give it. */
  it("wires no node into itself, though what it gives could go into what it takes: the value is read as what the input takes, and said where it cannot be", () => {
    const { blueprint, problems } = parseBlueprint("both = join left: both", kit);
    expect([blueprint.wires, problems.map((problem) => problem.line)]).toEqual([[], [1]]);
  });

  /** What a kind there is none of gives is not known here: its wire comes out of what it gives, called value, the name the text writes the wire back with. */
  it("wires from a node of a kind there is none of out of its value, as one written so is wired", () => {
    const bare = parseBlueprint("x = teleport\nfit = trend table: x", kit).blueprint;
    expect(bare.wires).toEqual([{ from: { node: "x", pin: "value" }, to: { node: "fit", pin: "table" } }]);
    expect(parseBlueprint("x = teleport\nfit = trend table: x.value", kit).blueprint).toEqual(bare);
  });

  it("names a node it was not told to name after its kind, apart from every other name", () => {
    const { blueprint } = parseBlueprint(["readout value: 1", "readout = weather-months", "readout value: 2"].join("\n"), kit);
    expect(blueprint.nodes.map((node) => node.id)).toEqual(["readout-2", "readout", "readout-3"]);
  });

  it("reads each value as its input takes it: words stay words, even when they look like a number", () => {
    const { blueprint } = parseBlueprint('no2-months station: 08019058 weekends: yes\nreadout value: -2.5 digits: 1\njoin on: "year month"', kit);
    expect(blueprint.nodes.map((node) => node.values)).toEqual([{ station: "08019058", weekends: true }, { value: -2.5, digits: 1 }, { on: "year month" }]);
  });

  it("reads a word as words wherever an input takes words, whatever the word, and whatever the node is wired into", () => {
    const { blueprint } = parseBlueprint(["heat = weather-months", "fit = trend table: heat x: later", "readout value: fit.per-ten"].join("\n"), kit);
    expect(blueprint.nodes[1]?.values).toEqual({ x: "later" });
  });

  it("reads a dial's value as whatever it is wired into takes it", () => {
    const { blueprint } = parseBlueprint(["where = dial value: 08019058", "level = dial value: 25", "no2-months station: where", "readout value: level"].join("\n"), kit);
    expect(blueprint.nodes.slice(0, 2).map((node) => node.values["value"])).toEqual(["08019058", 25]);
  });

  /** As its board turns it: the way the first input it is wired into is written. */
  it("reads a dial wired into several inputs as the first of them takes it", () => {
    const first = (lines: readonly string[]) => parseBlueprint(lines.join("\n"), kit).blueprint.nodes[0]?.values["value"];
    expect(first(["level = dial value: 1", "readout value: level", "no2-months station: 08019058 weekends: level"])).toBe(1);
    expect(first(["level = dial value: 1", "no2-months station: 08019058 weekends: level", "readout value: level"])).toBe(true);
  });

  it("puts a node where its line says, and says whether every node was put, and which were", () => {
    expect(parseBlueprint("weather-months @ 40 -20", kit)).toMatchObject({ blueprint: { nodes: [{ x: 40, y: -20 }] }, placed: true });
    const some = parseBlueprint("weather-months @ 40 -20\nreadout value: 1", kit);
    expect([some.placed, [...some.standing]]).toEqual([false, ["weather-months"]]);
  });

  /** Where the text and what it draws point at each other: the text opened at the line of the node chosen. */
  it("says on which line each node is written, counting comments and blank lines as it counts a problem's, a node whose line says something it cannot read among them", () => {
    const read = parseBlueprint(["# the heat", "heat = weather-months", "", "readout value: 1", "readout value: lots", "= join", "readout value: 2"].join("\n"), kit);
    expect([...read.lines]).toEqual([
      ["heat", 2],
      ["readout", 4],
      ["readout-2", 5],
      ["readout-3", 7],
    ]);
  });

  it("reads past comments and blank lines, and keeps the escapes of a quoted value", () => {
    const { blueprint } = parseBlueprint('# the heat\n\nweather-months "a \\"warm\\" one\\nsecond line" # here', kit);
    expect(blueprint.nodes[0]?.title).toBe('a "warm" one\nsecond line');
  });

  it("says what it could not read, by line, and reads the rest", () => {
    const { blueprint, problems } = parseBlueprint(["weather-months stattion: D5", "readout value: lots", "= join", "a = weather-months", "a = weather-months"].join("\n"), kit);
    expect(said(problems)).toEqual([
      { line: 1, message: "weather-months takes no stattion" },
      { line: 2, message: "value takes a number, not lots" },
      { line: 3, message: "a line names a kind of node, as in: heat = weather-months station: D5" },
      { line: 5, message: "a is the name of line 4 already: give this one another name, as in: a-2 = weather-months" },
    ]);
    expect(blueprint.nodes.map((node) => node.id)).toEqual(["weather-months", "readout", "a"]);
  });

  it("says what is wrong with a line it cannot read as a node, and on which line, counting comments and blank lines, and makes no node of it", () => {
    const { blueprint, problems } = parseBlueprint(
      [
        "# what a hand might write",
        'weather-months "Heat at the Fabra',
        "",
        "heat.max = weather-months",
        "weather-months @ 40",
        "weather-months @ 40 120 station: D5",
        "weather-months station:",
        "weather-months D5",
        "heat = weather-months station: D5",
      ].join("\n"),
      kit,
    );
    expect(said(problems)).toEqual([
      { line: 2, message: "a quote is not closed" },
      { line: 4, message: "heat.max cannot name a node: a name is letters, digits and dashes" },
      { line: 5, message: "@ ends a line with where the node stands: @ 40 120" },
      { line: 6, message: "@ ends a line with where the node stands: @ 40 120" },
      { line: 7, message: "station: has no value" },
      { line: 8, message: "D5 is not an input and its value, as in: station: D5" },
    ]);
    expect(blueprint.nodes.map((node) => node.id)).toEqual(["heat"]);
  });

  /** The run hands a node yes or no by the same rule (`flagOf`): what the text reads as yes, a node is handed as yes. */
  it("reads an input that takes yes or no as a run hands it one: yes, true, on and 1 are yes, and no, false, off and 0 no", () => {
    const words = ["yes", "true", "on", "1", "no", "false", "off", "0"];
    const { blueprint, problems } = parseBlueprint(words.map((word) => `no2-months station: 08019058 weekends: ${word}`).join("\n"), kit);
    const read = blueprint.nodes.map((node) => node.values["weekends"]);
    expect([problems, read]).toEqual([[], [true, true, true, true, false, false, false, false]]);
    expect(read).toEqual(words.map((word) => literalAs("flag", word)));
  });

  it("reads a dial's value wired into yes or no as yes where it says yes, 1 among them, and as no where it says anything else", () => {
    const { blueprint } = parseBlueprint(["ones = dial value: 1", "doubt = dial value: maybe", "no2-months station: 08019058 weekends: ones", "no2-months station: 08019058 weekends: doubt"].join("\n"), kit);
    expect(blueprint.nodes.slice(0, 2).map((node) => node.values["value"])).toEqual([true, false]);
  });

  it("says so when an input that takes yes or no is written anything else, and reads the rest of its line", () => {
    const { blueprint, problems } = parseBlueprint("no2-months station: 08019058 weekends: maybe", kit);
    expect(said(problems)).toEqual([{ line: 1, message: "weekends takes yes or no, not maybe" }]);
    expect(blueprint.nodes[0]?.values).toEqual({ station: "08019058" });
  });

  it("says so when what an input takes can only come along a wire, and the value names no node", () => {
    const { blueprint, problems } = parseBlueprint("join left: heat", kit);
    expect(said(problems)).toEqual([{ line: 1, message: "left takes a table, wired from a node: heat names none" }]);
    expect(blueprint.nodes[0]?.values).toEqual({});
  });

  it("keeps a node of a kind there is none of, as written, for whoever has that kind", () => {
    const { blueprint, problems } = parseBlueprint("teleport to: mars", kit);
    expect(problems).toEqual([]);
    expect(blueprint.nodes[0]).toMatchObject({ kind: "teleport", values: { to: "mars" } });
  });
});
