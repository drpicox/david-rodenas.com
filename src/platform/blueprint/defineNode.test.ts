import { describe, expect, it } from "vitest";
import type { Blueprint } from "./Blueprint";
import { coreTypes } from "./coreTypes";
import { defineNode } from "./defineNode";
import { evaluateBlueprint } from "./run/evaluateBlueprint";
import { kitOf } from "./kitOf";
import type { InputPin, Literal, OutputPin } from "./NodeKind";
import { dialNode } from "./nodes/dialNode";
import type { StraightLine } from "./StraightLine";
import type { Table } from "./Table";

const TABLE: Table = { columns: [{ name: "year", kind: "number", key: true }], rows: [{ year: 2024 }, { year: 2025 }] };
const LINE: StraightLine = { x: "year", y: "days", slope: 0.5, intercept: -1000, from: 2000, to: 2025 };
const A_DECADE = { per: "a decade", over: "each decade" };
/** A kind that counts the rows of a table, along a column it may be told: what the kinds below give, right and wrong. */
const about = {
  title: "Giving",
  role: "step",
  shelf: "Test",
  summary: "gives what it should not",
  inputs: [
    { name: "table", label: "table", type: "table" },
    { name: "x", label: "along", type: "text", optional: true },
  ],
  outputs: [{ name: "count", label: "count", type: "number" }],
} as const;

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

  it("does not build where its run gives an output it does not declare, in place of one it does or beside it, or one as another type, or leaves one out", () => {
    const misnamed = defineNode({
      name: "misnamed",
      ...about,
      // @ts-expect-error: it gives no output called counted
      run: ({ table }) => ({ outputs: { counted: table.rows.length } }),
    });
    const beside = defineNode({
      name: "beside",
      ...about,
      // @ts-expect-error: it gives no output called counted, though it gives the count it does give beside it
      run: ({ table }) => ({ outputs: { count: table.rows.length, counted: table.rows.length } }),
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
    expect([misnamed, beside, mistyped, lacking].map((kind) => kind.run({ table: TABLE }, { read: () => "" }))).toEqual([
      { outputs: { counted: 2 } },
      { outputs: { count: 2, counted: 2 } },
      { outputs: { count: "2" } },
      { said: "nothing" },
    ]);
  });

  /**
   * A name misspelt among right ones is the slip a hand makes: a column
   * settled as colum beside the x it settles, which no bench would ever say,
   * since each asks the run of its inputs by their own names.
   */
  it("does not build where its run says what it settled, or what it took a value to mean, of an input it does not have, or how to read an output it does not have, alone or beside one it has; nor where it gives what no run gives", () => {
    const unsettled = defineNode({
      name: "unsettled",
      ...about,
      // @ts-expect-error: it has no input called column to settle
      run: ({ table }) => ({ outputs: { count: table.rows.length }, settled: { column: "year" } }),
    });
    const settledBeside = defineNode({
      name: "settled-beside",
      ...about,
      // @ts-expect-error: it has no input called colum, though it has the x it settles beside it
      run: ({ table }) => ({ outputs: { count: table.rows.length }, settled: { x: "year", colum: "year" } }),
    });
    const meantBeside = defineNode({
      name: "meant-beside",
      ...about,
      // @ts-expect-error: it has no input called y to say what it meant by, though it has the x it says it of
      run: ({ table }) => ({ outputs: { count: table.rows.length }, means: { x: "the years", y: "the days" } }),
    });
    const changedBeside = defineNode({
      name: "changed-beside",
      ...about,
      // @ts-expect-error: it gives no output called counted to say how it is read, though it says it of the count it gives
      run: ({ table }) => ({ outputs: { count: table.rows.length }, changes: { count: A_DECADE, counted: A_DECADE } }),
    });
    const misspelt = defineNode({
      name: "misspelt",
      ...about,
      // @ts-expect-error: no run gives a setled, which no bench would read: what it settled is its settled
      run: ({ table }) => ({ outputs: { count: table.rows.length }, setled: { x: "year" } }),
    });
    const oneOfTwo = defineNode({
      name: "one-of-two",
      ...about,
      // @ts-expect-error: one of the ways it may go settles an input it has not got, though the other settles only one it has
      run: ({ table, x }) => (x === undefined ? { outputs: { count: table.rows.length }, settled: { x: "year" } } : { outputs: { count: table.rows.length }, settled: { x, colum: x } }),
    });
    expect([unsettled, settledBeside, meantBeside, changedBeside, misspelt, oneOfTwo].map((kind) => kind.run({ table: TABLE }, { read: () => "" }))).toEqual([
      { outputs: { count: 2 }, settled: { column: "year" } },
      { outputs: { count: 2 }, settled: { x: "year", colum: "year" } },
      { outputs: { count: 2 }, means: { x: "the years", y: "the days" } },
      { outputs: { count: 2 }, changes: { count: A_DECADE, counted: A_DECADE } },
      { outputs: { count: 2 }, setled: { x: "year" } },
      { outputs: { count: 2 }, settled: { x: "year" } },
    ]);
  });

  it("builds where its run says what it settled, or meant, of its own inputs, and how its own outputs are read, in each way it may go", () => {
    const owned = defineNode({
      name: "owned",
      ...about,
      run: ({ table, x }) =>
        x === undefined
          ? { outputs: { count: table.rows.length }, settled: { x: "year" }, means: { x: "the years" }, changes: { count: A_DECADE } }
          : { outputs: { count: table.rows.length }, said: `along ${x}` },
    });
    expect([owned.run({ table: TABLE }, { read: () => "" }), owned.run({ table: TABLE, x: "month" }, { read: () => "" })]).toEqual([
      { outputs: { count: 2 }, settled: { x: "year" }, means: { x: "the years" }, changes: { count: A_DECADE } },
      { outputs: { count: 2 }, said: "along month" },
    ]);
  });

  /**
   * A pin written apart from its kinds, to be shared among them, and typed
   * only as a pin is, is named by any words at all: the compiler would then
   * let a run read, and settle, any name. Written as the words it is, it is
   * taken (`CAPTION.pin`).
   */
  it("does not build where a pin of it is named by any words at all, as one written apart and typed only as a pin is; and builds with one written as the words it is", () => {
    const loose: InputPin = { name: "caption", label: "caption", type: "text", optional: true };
    const words = { name: "caption", label: "caption", type: "text", optional: true } as const satisfies InputPin;
    const counted: OutputPin = { name: "count", label: "count", type: "number" };
    const pins = { title: "Shared", role: "step", shelf: "Test", summary: "takes a pin written apart" } as const;
    // @ts-expect-error: its caption is named by any words at all
    const unnamed = defineNode({ name: "unnamed", ...pins, inputs: [{ name: "table", label: "table", type: "table" }, loose], outputs: [], run: ({ table }) => ({ said: `${table.rows.length}` }) });
    // @ts-expect-error: its count is named by any words at all
    const ungiven = defineNode({ name: "ungiven", ...pins, inputs: [{ name: "table", label: "table", type: "table" }], outputs: [counted], run: ({ table }) => ({ outputs: { count: table.rows.length } }) });
    const named = defineNode({ name: "named", ...pins, inputs: [{ name: "table", label: "table", type: "table" }, words], outputs: [], run: ({ table, caption }) => ({ said: `${table.rows.length} ${caption ?? "rows"}` }) });
    expect([unnamed, ungiven, named].map((kind) => kind.run({ table: TABLE }, { read: () => "" }))).toEqual([{ said: "2" }, { outputs: { count: 2 } }, { said: "2 rows" }]);
  });
});
