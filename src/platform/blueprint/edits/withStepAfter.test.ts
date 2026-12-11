import { describe, expect, it } from "vitest";
import { aKit } from "../aKit";
import type { Blueprint, PlacedNode } from "../Blueprint";
import { kitOf } from "../kitOf";
import type { NodeKind } from "../NodeKind";
import { withStepAfter } from "./withStepAfter";

/** Nights, read by a picture and by a trend, whose figure is on the board: a table that two things read, as A year a row is in One season. */
const READ_TWICE: Blueprint = {
  nodes: [
    { id: "n", kind: "nights", x: 0, y: 0, values: {} },
    { id: "bars", kind: "bars", x: 316, y: 0, values: {} },
    { id: "trend", kind: "trend", x: 316, y: 200, values: { y: "nights" } },
    { id: "readout", kind: "readout", x: 632, y: 200, values: {} },
  ],
  wires: [
    { from: { node: "n", pin: "table" }, to: { node: "bars", pin: "table" } },
    { from: { node: "n", pin: "table" }, to: { node: "trend", pin: "table" } },
    { from: { node: "trend", pin: "per-ten" }, to: { node: "readout", pin: "value" } },
  ],
};
const TABLE = { node: "n", pin: "table" };
const step = (kind: string, values: PlacedNode["values"] = {}): PlacedNode => ({ id: kind, kind, x: 0, y: 0, values });

describe("a step put in after an output", () => {
  /**
   * What every reader who tried the blueprints did in the fourth task, and
   * failed at or took a dozen actions over: a filter added after a table
   * stood loose, keeping its rows where no one looked, while the picture and
   * the figure still read the table before it.
   */
  it("goes into the chain where it gives what it takes, a table for a table: wired from the output, and every input the output fed fed from it instead", () => {
    const put = withStepAfter(READ_TWICE, aKit, TABLE, step("keep", { column: "year", is: "at-least", value: 2002 }));
    expect(put?.readers).toEqual(["bars", "trend"]);
    expect(put?.blueprint.wires).toEqual([
      { from: { node: "keep", pin: "table" }, to: { node: "bars", pin: "table" } },
      { from: { node: "keep", pin: "table" }, to: { node: "trend", pin: "table" } },
      { from: { node: "trend", pin: "per-ten" }, to: { node: "readout", pin: "value" } },
      { from: TABLE, to: { node: "keep", pin: "table" } },
    ]);
    expect(put?.blueprint.nodes.at(-1)).toEqual({ id: "keep", kind: "keep", x: 0, y: 0, values: { column: "year", is: "at-least", value: 2002 } });
  });

  it("is set beside the output where it only looks at what it gives, a picture or a statistic: wired from it, and nothing that read it moved", () => {
    for (const kind of ["bars", "summary"]) {
      const put = withStepAfter(READ_TWICE, aKit, TABLE, step(kind));
      expect(put?.readers, kind).toEqual([]);
      expect(put?.blueprint.wires, kind).toEqual([...READ_TWICE.wires, { from: TABLE, to: { node: kind, pin: "table" } }]);
    }
  });

  it("is wired into the input asked for, where more than one takes what the output gives: the table a join sets another beside", () => {
    const put = withStepAfter(READ_TWICE, aKit, TABLE, step("join"), "right");
    expect(put?.blueprint.wires.at(-1)).toEqual({ from: TABLE, to: { node: "join", pin: "right" } });
    expect(withStepAfter(READ_TWICE, aKit, TABLE, step("join"))?.blueprint.wires.at(-1)).toEqual({ from: TABLE, to: { node: "join", pin: "left" } });
  });

  /**
   * What the review of the step that goes into the chain found with a dial
   * chosen: ＋ Node wired its value into the first input of whatever was
   * taken that takes a dial's value, wherever it came — the column a filter
   * keeps, the order of a sort, the place a source reads — and a number into
   * how many of the most a table keeps.
   */
  it("is wired, where no input is asked for, into its first input alone, where that takes what the output gives: the table a step works on, the number a figure shows; never into one further down, which the output would set by chance", () => {
    const perTen = { node: "trend", pin: "per-ten" };
    expect(withStepAfter(READ_TWICE, aKit, perTen, { ...step("readout"), id: "figure" })?.blueprint.wires.at(-1), "a figure of the number").toEqual({ from: perTen, to: { node: "figure", pin: "value" } });
    expect(withStepAfter(READ_TWICE, aKit, perTen, step("top")), "how many of the most").toBeNull();
    expect(withStepAfter(READ_TWICE, aKit, perTen, step("histogram")), "how many bins").toBeNull();
  });

  it("follows no dial, which a hand wires into the input it is to turn: nothing is put after it", () => {
    const dialled: Blueprint = { ...READ_TWICE, nodes: [...READ_TWICE.nodes, { id: "station", kind: "dial", x: 0, y: 0, values: { value: "X4" } }] };
    const value = { node: "station", pin: "value" };
    expect(withStepAfter(dialled, aKit, value, step("keep")), "a filter, whose column it would set").toBeNull();
    expect(withStepAfter(dialled, aKit, value, { ...step("readout"), id: "figure" }), "a figure of it").toBeNull();
    expect(withStepAfter(dialled, aKit, value, step("nights")), "a source, whose first input it would set").toBeNull();
  });

  it("puts nothing in where none of its inputs takes what the output gives, or is wired at all, or the output is not there", () => {
    expect(withStepAfter(READ_TWICE, aKit, TABLE, step("readout")), "a number, after a table").toBeNull();
    expect(withStepAfter(READ_TWICE, aKit, { node: "trend", pin: "per-ten" }, step("keep")), "a filter, after a number").toBeNull();
    expect(withStepAfter(READ_TWICE, aKit, { node: "trend", pin: "per-ten" }, step("dial"), "value"), "a dial, which is turned by hand, though its value is asked for").toBeNull();
    const words: NodeKind = { name: "words", title: "Words", role: "source", shelf: "Test", summary: "some words, as the rocket gives where it goes", inputs: [], outputs: [{ name: "text", label: "text", type: "text" }], run: () => ({ outputs: { text: "Proxima" } }) };
    const worded: Blueprint = { nodes: [{ id: "said", kind: "words", x: 0, y: 0, values: {} }], wires: [] };
    expect(withStepAfter(worded, kitOf([...aKit.kinds.values(), words], [...aKit.types.values()]), { node: "said", pin: "text" }, step("note")), "a note, a remark, after words").toBeNull();
    expect(withStepAfter(READ_TWICE, aKit, { node: "gone", pin: "table" }, step("keep")), "after nothing").toBeNull();
    expect(withStepAfter(READ_TWICE, aKit, TABLE, step("no-such-kind")), "of no kind there is").toBeNull();
  });

  it("is one new blueprint, the one it was put in left as it was", () => {
    const before = JSON.stringify(READ_TWICE);
    withStepAfter(READ_TWICE, aKit, TABLE, step("keep"));
    expect(JSON.stringify(READ_TWICE)).toBe(before);
  });
});
