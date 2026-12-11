import { describe, expect, it } from "vitest";
import { aKit } from "../aKit";
import type { Blueprint } from "../Blueprint";
import { coreNodes } from "../coreNodes";
import { coreTypes } from "../coreTypes";
import { dialsOf } from "./dialsOf";
import type { Evaluation } from "../Evaluation";
import { evaluateBlueprint } from "./evaluateBlueprint";
import { kitOf } from "../kitOf";
import type { Literal, NodeKind } from "../NodeKind";
import { parseBlueprint } from "../text/parseBlueprint";

describe("the dials on a blueprint's board", () => {
  const { blueprint } = parseBlueprint(['where = dial "Where" value: X4 @ 0 200', "since = dial value: 2010 @ 0 0", "nights from: since place: where @ 300 0", "free = dial value: hello @ 0 400"].join("\n"), aKit);

  it("stand in the order the blueprint's text has them", () => {
    expect(dialsOf(blueprint, aKit, () => "").map((dial) => dial.node)).toEqual(["where", "since", "free"]);
  });

  it("are turned the way the input they are wired into is written, and say their value as it does", () => {
    const [where, since] = dialsOf(blueprint, aKit, () => "");
    expect(since).toMatchObject({ label: "from", value: 2010, editor: { kind: "number", min: 1990, max: 2030 }, said: "2010", targets: [{ node: "nights", pin: "from" }] });
    expect(where).toMatchObject({ label: "Where", value: "X4", said: "el Raval" });
  });

  it("are sliders when wired into a filter that compares numbers, however few the numbers are, where a filter's own value would be a list of them", () => {
    const filtered = parseBlueprint(["since = dial value: 2001", "n = nights", "k = keep table: n column: year is: at-least value: since"].join("\n"), aKit).blueprint;
    const evaluation = evaluateBlueprint(filtered, aKit, { read: () => "" });
    expect(dialsOf(filtered, aKit, () => "", evaluation)[0]?.editor).toEqual({ kind: "number", min: 2000, max: 2004, step: 1 });
  });

  it("are words when wired into a node of a kind there is none of, as a blueprint kept from before the kind went has", () => {
    const gone: Blueprint = {
      nodes: [
        { id: "d", kind: "dial", x: 0, y: 0, values: { value: 3 } },
        { id: "x", kind: "gone", x: 300, y: 0, values: {} },
      ],
      wires: [{ from: { node: "d", pin: "value" }, to: { node: "x", pin: "n" } }],
    };
    expect(dialsOf(gone, aKit, () => "")[0]).toMatchObject({ label: "dial", editor: { kind: "text" }, said: "3" });
  });

  it("are words when wired into nothing", () => {
    expect(dialsOf(blueprint, aKit, () => "")[2]).toMatchObject({ label: "dial", editor: { kind: "text" }, said: "hello" });
  });

  it("are called, with no title and nothing to turn, what the kit calls their kind", () => {
    const kinds = new Map([...aKit.kinds].map(([name, kind]) => [name, name === "dial" ? { ...kind, title: "Setting" } : kind]));
    expect(dialsOf(blueprint, { ...aKit, kinds }, () => "")[2]).toMatchObject({ label: "setting", said: "hello" });
  });

  it("say under them what the value chosen is, where the list it is chosen from says", () => {
    const told = (value: string) => {
      const kinds = new Map([...aKit.kinds].map(([name, kind]) => [name, name === "nights" ? { ...kind, inputs: kind.inputs.map((pin) => (pin.name === "place" ? { ...pin, editor: { kind: "choice" as const, choices: [{ value: "WU", label: "Badalona" }, { value: "X4", label: "el Raval", about: "in the old town" }] } } : pin)) } : kind]));
      const { blueprint: chosen } = parseBlueprint([`where = dial value: ${value}`, "nights place: where"].join("\n"), aKit);
      return dialsOf(chosen, { ...aKit, kinds }, () => "")[0];
    };
    expect(told("X4")).toMatchObject({ said: "el Raval", about: "in the old town" });
    expect(told("WU"), "a value its list says nothing more of").not.toHaveProperty("about");
    expect(dialsOf(blueprint, aKit, () => "")[1], "a dial that is no choice").not.toHaveProperty("about");
  });

  /** Turned to torrid nights with the threshold moved to 22, the first example's dial said the daily minimum at least 25 °C, while its bars counted nights of at least 22. */
  it("say under them what the value chosen means as the node they turn took it, where it says, rather than what the list says of the value alone", () => {
    const counted: NodeKind = {
      name: "counted",
      title: "Counted",
      role: "source",
      shelf: "Test",
      summary: "days of a kind, the threshold moved if asked",
      inputs: [
        { name: "kind", label: "kind", type: "text", initial: "hot", editor: { kind: "choice", choices: [{ value: "hot", label: "hot days", about: "at least 25" }, { value: "cold", label: "cold days", about: "below 0" }] } },
        { name: "threshold", label: "threshold", type: "number", optional: true },
      ],
      outputs: [{ name: "n", label: "n", type: "number" }],
      run: ({ kind, threshold }) => ({ outputs: { n: 1 }, ...(threshold !== undefined && { means: { kind: `${kind === "hot" ? "at least" : "below"} ${String(threshold)}` } }) }),
    };
    const kit = kitOf([...coreNodes, counted], coreTypes);
    const { blueprint } = parseBlueprint(['kind = dial "Kind of day" value: hot', "c = counted kind: kind threshold: 22"].join("\n"), kit);
    const ran = evaluateBlueprint(blueprint, kit, { read: () => "" });
    expect(dialsOf(blueprint, kit, () => "", ran)[0]).toMatchObject({ said: "hot days", about: "at least 22" });
    expect(dialsOf(blueprint, kit, () => "")[0], "before it has run").toMatchObject({ about: "at least 25" });
    const unmoved = parseBlueprint(['kind = dial "Kind of day" value: hot', "c = counted kind: kind"].join("\n"), kit).blueprint;
    expect(dialsOf(unmoved, kit, () => "", evaluateBlueprint(unmoved, kit, { read: () => "" }))[0], "where the node says nothing of it").toMatchObject({ about: "at least 25" });
    const last = ran.get("c");
    const waiting: Evaluation = new Map([...ran, ["c", { state: "waiting", path: "/data/station.json", ...(last?.state === "done" && { was: last }) }]]);
    expect(dialsOf(blueprint, kit, () => "", waiting)[0], "while it waits for a file, as it last took the value").toMatchObject({ about: "at least 22" });
    const turned = parseBlueprint(['kind = dial "Kind of day" value: cold', "c = counted kind: kind threshold: 22"].join("\n"), kit).blueprint;
    expect(dialsOf(turned, kit, () => "", waiting)[0], "turned while it waits, which it never took").toMatchObject({ said: "cold days", about: "below 0" });
  });

  /** Turned to every station, the first example's bars stood every station's years on one another, a jumble no reader could read. */
  it("leave out of their list what pools many series at once, where what they turn is drawn as one series; but never what they are set to", () => {
    const kinds = new Map([...aKit.kinds].map(([name, kind]) => [name, name === "nights" ? { ...kind, inputs: kind.inputs.map((pin) => (pin.name === "place" ? { ...pin, editor: { kind: "choice" as const, choices: [{ value: "WU", label: "Badalona" }, { value: "X4", label: "el Raval" }, { value: "all", label: "every place", pools: true }] } } : pin)) } : kind]));
    const pooling = { ...aKit, kinds };
    const offered = (lines: readonly string[]) => {
      const editor = dialsOf(parseBlueprint(lines.join("\n"), pooling).blueprint, pooling, () => "")[0]?.editor;
      return editor?.kind === "choice" ? editor.choices.map((choice) => choice.label) : [];
    };
    expect(offered(["where = dial value: X4", "n = nights place: where", "k = keep table: n", 'bars "Nights" table: k'])).toEqual(["Badalona", "el Raval"]);
    expect(offered(["where = dial value: X4", "n = nights place: where", "scatter table: n"]), "a scatter draws every place's dots apart").toEqual(["Badalona", "el Raval", "every place"]);
    expect(offered(["where = dial value: all", "n = nights place: where", 'bars "Nights" table: n'])).toEqual(["Badalona", "el Raval", "every place"]);
    expect(offered(["where = dial value: X4", "a = nights place: where", "b = nights place: where", "scatter table: a", 'bars "Nights" table: b']), "wired into two, the second drawn as bars").toEqual(["Badalona", "el Raval"]);
  });

  /** Typed 1 while it turned nothing, then wired into a fitted line, a dial drew the line while it said no, and its box was left empty. */
  it("say yes or no as the run hands it on, where they are wired into yes or no holding what was written while they turned nothing", () => {
    const fitting = (value: Literal): Blueprint => ({
      nodes: [
        { id: "n", kind: "nights", x: 0, y: 0, values: {} },
        { id: "d", kind: "dial", x: 0, y: 200, values: { value } },
        { id: "s", kind: "scatter", x: 300, y: 0, values: {} },
      ],
      wires: [
        { from: { node: "n", pin: "table" }, to: { node: "s", pin: "table" } },
        { from: { node: "d", pin: "value" }, to: { node: "s", pin: "fit" } },
      ],
    });
    const values: Literal[] = ["1", 1, "yes", true, "0", 0, "maybe", false];
    const said = values.map((value) => {
      const blueprint = fitting(value);
      const scatter = evaluateBlueprint(blueprint, aKit, { read: () => "" }).get("s");
      const dial = dialsOf(blueprint, aKit, () => "")[0];
      return [dial?.editor.kind, dial?.said, scatter?.state === "done" && scatter.inputs["fit"] === true ? "yes" : "no"];
    });
    expect(said).toEqual(values.map((_, at) => ["flag", ...(at < 4 ? ["yes", "yes"] : ["no", "no"])]));
  });

  it("are none, on a blueprint without one", () => {
    const empty: Blueprint = { nodes: [], wires: [] };
    expect(dialsOf(empty, aKit, () => "")).toEqual([]);
  });
});
