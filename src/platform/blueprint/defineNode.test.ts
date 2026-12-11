import { describe, expect, it } from "vitest";
import type { Blueprint } from "./Blueprint";
import { coreTypes } from "./coreTypes";
import { defineNode } from "./defineNode";
import { evaluateBlueprint } from "./evaluateBlueprint";
import { kitOf } from "./kitOf";
import type { Literal } from "./NodeKind";
import { dialNode } from "./nodes/dialNode";
import type { StraightLine } from "./StraightLine";
import type { Table } from "./Table";

const TABLE: Table = { columns: [{ name: "year", kind: "number", key: true }], rows: [{ year: 2024 }, { year: 2025 }] };
const LINE: StraightLine = { x: "year", y: "days", slope: 0.5, intercept: -1000, from: 2000, to: 2025 };

/** A kind that takes every type of wire the frame has, some of which it may do without. */
const taking = defineNode({
  name: "taking",
  title: "Taking",
  role: "step",
  shelf: "Test",
  summary: "takes one of everything",
  inputs: [
    { name: "count", label: "count", type: "number", initial: 1 },
    { name: "words", label: "words", type: "text", initial: "" },
    { name: "whole", label: "whole", type: "flag", initial: false },
    { name: "table", label: "table", type: "table" },
    { name: "line", label: "line", type: "line", optional: true },
    { name: "left", label: "left", type: "text", optional: true },
    { name: "chosen", label: "chosen", type: "number", optional: true, initial: 7 },
  ],
  outputs: [{ name: "count", label: "count", type: "number" }],
  run: (inputs) => ({ outputs: { count: inputs.count + inputs.table.rows.length }, settled: { left: inputs.left ?? "itself" } }),
});

/** A kind that gives a number, some words, yes or no, a table and a line, to wire into another. */
const giving = defineNode({
  name: "giving",
  title: "Giving",
  role: "source",
  shelf: "Test",
  summary: "gives one of everything",
  inputs: [],
  outputs: [
    { name: "count", label: "count", type: "number" },
    { name: "words", label: "words", type: "text" },
    { name: "whole", label: "whole", type: "flag" },
    { name: "table", label: "table", type: "table" },
    { name: "line", label: "line", type: "line" },
  ],
  run: () => ({ outputs: { count: 3, words: "three", whole: true, table: TABLE, line: LINE } }),
});

const kit = kitOf([taking, giving, dialNode], coreTypes);
const placed = (id: string, kind: string, values: Readonly<Record<string, Literal>> = {}) => ({ id, kind, x: 0, y: 0, values });
const into = (from: string, pin: string, input = pin) => ({ from: { node: from, pin }, to: { node: "taking", pin: input } });
/** What the run handed the kind that takes everything, and what that gave and settled. */
const ran = (blueprint: Blueprint) => {
  const result = evaluateBlueprint(blueprint, kit, { read: () => "" }).get("taking");
  return result?.state === "done" ? { handed: result.inputs, gave: result.outputs, settled: result.settled } : result;
};

describe("a kind written so that the compiler holds its run to what it declares", () => {
  /** What its inputs are said to hold is what it is handed: the run makes every one its type before it runs, so the kind converts nothing. */
  it("is handed each input as its type says, whether it was written by hand, turned on a dial, or given by the node before: a number, words, yes or no, a table, a line", () => {
    const written = ran({ nodes: [placed("giving", "giving"), placed("taking", "taking", { count: "12", words: 2025, whole: "yes" })], wires: [into("giving", "table")] });
    const dialled = ran({
      nodes: [placed("giving", "giving"), placed("one", "dial", { value: "12" }), placed("two", "dial", { value: 2025 }), placed("three", "dial", { value: "yes" }), placed("taking", "taking")],
      wires: [into("giving", "table"), into("one", "value", "count"), into("two", "value", "words"), into("three", "value", "whole")],
    });
    const given = ran({ nodes: [placed("giving", "giving"), placed("taking", "taking")], wires: ["count", "words", "whole", "table", "line"].map((pin) => into("giving", pin)) });
    const asWritten = { count: 12, words: "2025", whole: true, table: TABLE, chosen: 7 };
    expect([written, dialled, given].map((each) => each && "handed" in each && each.handed)).toEqual([asWritten, asWritten, { count: 3, words: "three", whole: true, table: TABLE, line: LINE, chosen: 7 }]);
  });

  it("is handed nothing at an input it may do without that starts with nothing, and what one it may do without starts with, where nothing is written or wired", () => {
    expect(ran({ nodes: [placed("giving", "giving"), placed("taking", "taking")], wires: [into("giving", "table")] })).toEqual({
      handed: { count: 1, words: "", whole: false, table: TABLE, chosen: 7 },
      gave: { count: 3 },
      settled: { left: "itself" },
    });
  });

  /**
   * What the compiler refuses: each line below is held to be refused by the
   * type check, and building fails the day one is not, so that a kind reads
   * only what it declares, each as it comes, and gives what it says.
   */
  it("does not build where its run reads an input it does not declare, or reads one as another type, or one it may be handed nothing at as though it were always handed something", () => {
    const kind = defineNode({
      name: "reading",
      title: "Reading",
      role: "step",
      shelf: "Test",
      summary: "reads what it may and what it may not",
      inputs: [
        { name: "count", label: "count", type: "number", initial: 1 },
        { name: "left", label: "left", type: "text", optional: true },
        { name: "graph", label: "graph", type: "a type no one declared" },
      ],
      outputs: [],
      run: (inputs) => {
        // @ts-expect-error: it has no input called counted
        const counted: unknown = inputs.counted;
        // @ts-expect-error: a count is a number, not words
        const words: string = inputs.count;
        // @ts-expect-error: what it may do without may be nothing
        const left: string = inputs.left;
        // @ts-expect-error: what flows along a type no one declared is to be looked at before it is used
        const graph: number = inputs.graph;
        return { said: [counted, words, left, graph].join() };
      },
    });
    expect(kind.run({ count: 2, graph: 3 }, { read: () => "" }).said).toBe(",2,,3");
  });

  it("does not build where its run gives an output it does not declare in place of one it does, or one as another type, or leaves one out, or settles an input it does not have", () => {
    const pins = { inputs: [{ name: "table", label: "table", type: "table" }], outputs: [{ name: "count", label: "count", type: "number" }] } as const;
    const about = { title: "Giving", role: "step", shelf: "Test", summary: "gives what it should not", ...pins } as const;
    const misnamed = defineNode({
      name: "misnamed",
      ...about,
      // @ts-expect-error: it gives no output called counted
      run: ({ table }) => ({ outputs: { counted: table.rows.length } }),
    });
    const mistyped = defineNode({
      name: "mistyped",
      ...about,
      // @ts-expect-error: its count is a number, not words
      run: ({ table }) => ({ outputs: { count: String(table.rows.length) } }),
    });
    const lacking = defineNode({
      name: "lacking",
      ...about,
      // @ts-expect-error: it says it gives a count, and gives none
      run: () => ({ said: "nothing" }),
    });
    const unsettled = defineNode({
      name: "unsettled",
      ...about,
      // @ts-expect-error: it has no input called column to settle
      run: ({ table }) => ({ outputs: { count: table.rows.length }, settled: { column: "year" } }),
    });
    expect([misnamed, mistyped, lacking, unsettled].map((kind) => kind.run({ table: TABLE }, { read: () => "" }))).toEqual([
      { outputs: { counted: 2 } },
      { outputs: { count: "2" } },
      { said: "nothing" },
      { outputs: { count: 2 }, settled: { column: "year" } },
    ]);
  });
});
