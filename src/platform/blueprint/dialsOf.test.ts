import { describe, expect, it } from "vitest";
import { aKit } from "./aKit";
import type { Blueprint } from "./Blueprint";
import { dialsOf } from "./dialsOf";
import { evaluateBlueprint } from "./evaluateBlueprint";
import { parseBlueprint } from "./parseBlueprint";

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
  });

  it("are none, on a blueprint without one", () => {
    const empty: Blueprint = { nodes: [], wires: [] };
    expect(dialsOf(empty, aKit, () => "")).toEqual([]);
  });
});
