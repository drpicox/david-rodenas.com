import { describe, expect, it } from "vitest";
import type { Blueprint, PlacedNode, Wire } from "../Blueprint";
import { coreTypes } from "../coreTypes";
import { evaluateBlueprint } from "./evaluateBlueprint";
import type { NodeResult } from "../Evaluation";
import { kitOf } from "../kitOf";
import type { NodeKind } from "../NodeKind";
import { Pending } from "../Pending";
import type { PinType } from "../PinType";
import type { Table } from "../Table";

const runs: string[] = [];

const numbers: NodeKind = {
  name: "numbers",
  title: "Numbers",
  role: "source",
  shelf: "Test",
  summary: "a table of the numbers up to a count",
  inputs: [{ name: "count", label: "count", type: "number", initial: 3 }],
  outputs: [{ name: "table", label: "table", type: "table" }],
  run: ({ count }) => {
    runs.push("numbers");
    const rows = Array.from({ length: Number(count) }, (_, at) => ({ n: at + 1 }));
    return { outputs: { table: { columns: [{ name: "n", kind: "number" }], rows } satisfies Table } };
  },
};

const total: NodeKind = {
  name: "total",
  title: "Total",
  role: "statistic",
  shelf: "Test",
  summary: "adds a column up",
  inputs: [
    { name: "table", label: "table", type: "table" },
    { name: "times", label: "times", type: "number", optional: true },
  ],
  outputs: [{ name: "sum", label: "sum", type: "number" }],
  run: ({ table, times }) => {
    runs.push("total");
    const sum = (table as Table).rows.reduce((all, row) => all + Number(row["n"]), 0) * (times === undefined ? 1 : Number(times));
    return { outputs: { sum }, settled: { times: times === undefined ? 1 : Number(times) } };
  },
};

const fragile: NodeKind = {
  name: "fragile",
  title: "Fragile",
  role: "step",
  shelf: "Test",
  summary: "refuses an odd sum",
  inputs: [{ name: "value", label: "value", type: "number" }],
  outputs: [{ name: "value", label: "value", type: "number" }],
  run: ({ value }) => {
    if (Number(value) % 2 === 1) throw new Error("an odd sum cannot be halved");
    return { outputs: { value: Number(value) / 2 } };
  },
};

const fetched: NodeKind = {
  name: "fetched",
  title: "Fetched",
  role: "source",
  shelf: "Test",
  summary: "a number kept in a file",
  inputs: [],
  outputs: [{ name: "value", label: "value", type: "number" }],
  run: (_inputs, { read }) => ({ outputs: { value: Number(read("/data/seven.txt")) } }),
};

const painter: NodeKind = {
  name: "painter",
  title: "Painter",
  role: "paint",
  shelf: "Test",
  summary: "paints a number",
  inputs: [{ name: "value", label: "value", type: "number" }],
  outputs: [],
  run: ({ value }) => ({ painting: { html: `<b>${String(value)}</b>`, caption: "a number in bold" } }),
};

/** A type of a feature's own, which can also go where a table goes. */
const pair: PinType = { name: "pair", label: "a pair", colour: "--bp-pair", describe: () => "a pair", becomes: { table: (value) => ({ columns: [{ name: "n", kind: "number" }], rows: (value as number[]).map((n) => ({ n })) }) } };
const pairs: NodeKind = { name: "pairs", title: "Pairs", role: "source", shelf: "Test", summary: "", inputs: [], outputs: [{ name: "pair", label: "pair", type: "pair" }], run: () => ({ outputs: { pair: [10, 20] } }) };
const dial: NodeKind = { name: "dial", title: "Dial", role: "dial", shelf: "Dials", summary: "", inputs: [{ name: "value", label: "value", type: "value" }], outputs: [{ name: "value", label: "value", type: "value" }], run: ({ value }) => ({ outputs: { value } }) };

const kit = kitOf([numbers, total, fragile, fetched, painter, pairs, dial], [...coreTypes, pair]);
const node = (id: string, kind: string, values: PlacedNode["values"] = {}): PlacedNode => ({ id, kind, x: 0, y: 0, values });
const wire = (from: string, out: string, to: string, into: string): Wire => ({ from: { node: from, pin: out }, to: { node: to, pin: into } });
const files = (held: Record<string, string>) => ({
  read: (path: string) => {
    const text = held[path];
    if (text === undefined) throw new Pending(path);
    return text;
  },
});
const done = (result: NodeResult | undefined) => (result?.state === "done" ? result : null);

describe("a blueprint, run", () => {
  it("runs each node after the ones its wires come from, handing each what the other gave", () => {
    const blueprint: Blueprint = { nodes: [node("sum", "total"), node("ns", "numbers", { count: 4 })], wires: [wire("ns", "table", "sum", "table")] };
    const results = evaluateBlueprint(blueprint, kit, files({}));
    expect(done(results.get("sum"))?.outputs["sum"]).toBe(10);
    expect(done(results.get("ns"))?.said).toBe("4 rows · n");
  });

  it("takes what is written on a node, or else what the input starts with, and leaves an optional one to the node", () => {
    const blueprint: Blueprint = { nodes: [node("ns", "numbers"), node("sum", "total")], wires: [wire("ns", "table", "sum", "table")] };
    const result = done(evaluateBlueprint(blueprint, kit, files({})).get("sum"));
    expect(result?.outputs["sum"]).toBe(6);
    expect(result?.settled).toEqual({ times: 1 });
  });

  it("says which inputs a node still needs, rather than running it without them", () => {
    const results = evaluateBlueprint({ nodes: [node("sum", "total")], wires: [] }, kit, files({}));
    expect(results.get("sum")).toEqual({ state: "missing", pins: ["table"] });
  });

  /** A stack given nothing to read said to choose where it reads its a and b from, the names its text gives the inputs its pins call first and second. */
  it("says them by the labels a reader sees on the node, not the names its text gives them", () => {
    const both: NodeKind = { name: "both", title: "Both", role: "step", shelf: "Test", summary: "two tables, one after the other", inputs: [{ name: "a", label: "first", type: "table" }, { name: "b", label: "second", type: "table" }], outputs: [], run: () => ({}) };
    const blueprint: Blueprint = { nodes: [node("ns", "numbers"), node("s", "both")], wires: [wire("ns", "table", "s", "b")] };
    expect(evaluateBlueprint(blueprint, kitOf([numbers, both], coreTypes), files({})).get("s")).toEqual({ state: "missing", pins: ["first"] });
    expect(evaluateBlueprint({ nodes: [node("s", "both")], wires: [] }, kitOf([both], coreTypes), files({})).get("s")).toEqual({ state: "missing", pins: ["first", "second"] });
  });

  it("hands no run words written where only a wire brings what an input takes, a table, and the node lacks it as though nothing were written there: words are no table, and a run handed them as one threw a programmer's error", () => {
    runs.length = 0;
    const results = evaluateBlueprint({ nodes: [node("sum", "total", { table: "a year a row" })], wires: [] }, kit, files({}));
    expect(results.get("sum")).toEqual({ state: "missing", pins: ["table"] });
    expect(runs).toEqual([]);
    const fed: Blueprint = { nodes: [node("ns", "numbers", { count: 2 }), node("sum", "total", { table: "a year a row" })], wires: [wire("ns", "table", "sum", "table")] };
    expect(done(evaluateBlueprint(fed, kit, files({})).get("sum"))?.outputs["sum"], "the words under a wire, which reads what it brings").toBe(3);
  });

  it("says when a blueprint names a kind there is none of", () => {
    expect(evaluateBlueprint({ nodes: [node("x", "teleport")], wires: [] }, kit, files({})).get("x")).toEqual({ state: "unknown" });
  });

  it("says in words why a node failed, and holds back the ones that needed it", () => {
    const blueprint: Blueprint = {
      nodes: [node("ns", "numbers", { count: 2 }), node("sum", "total"), node("half", "fragile"), node("shown", "painter")],
      wires: [wire("ns", "table", "sum", "table"), wire("sum", "sum", "half", "value"), wire("half", "value", "shown", "value")],
    };
    const results = evaluateBlueprint(blueprint, kit, files({}));
    expect(results.get("half")).toMatchObject({ state: "failed", message: "an odd sum cannot be halved" });
    expect(results.get("shown")).toEqual({ state: "blocked", by: "half" });
  });

  it("waits for a file on its way, and runs once it is there", () => {
    const blueprint: Blueprint = { nodes: [node("seven", "fetched"), node("shown", "painter")], wires: [wire("seven", "value", "shown", "value")] };
    const waiting = evaluateBlueprint(blueprint, kit, files({}));
    expect(waiting.get("seven")).toEqual({ state: "waiting", path: "/data/seven.txt" });
    expect(waiting.get("shown")).toEqual({ state: "blocked", by: "seven", fetching: "/data/seven.txt" });
    const arrived = evaluateBlueprint(blueprint, kit, files({ "/data/seven.txt": "7" }), waiting);
    expect(done(arrived.get("shown"))?.painting).toEqual({ html: "<b>7</b>", caption: "a number in bold" });
  });

  /**
   * A node held back said it waited for the node just before it, which
   * waited too, and so on back: what held them all back, a node that failed
   * or a file on its way, was never said after the first of them.
   */
  it("holds back every node after one that did not answer, however far along, by that one, and says which file it waits for where it waits for one", () => {
    const blueprint: Blueprint = {
      nodes: [node("ns", "numbers", { count: 2 }), node("sum", "total"), node("half", "fragile"), node("quarter", "fragile"), node("shown", "painter")],
      wires: [wire("ns", "table", "sum", "table"), wire("sum", "sum", "half", "value"), wire("half", "value", "quarter", "value"), wire("quarter", "value", "shown", "value")],
    };
    const failed = evaluateBlueprint(blueprint, kit, files({}));
    expect([failed.get("quarter"), failed.get("shown")]).toEqual([
      { state: "blocked", by: "half" },
      { state: "blocked", by: "half" },
    ]);
    const far: Blueprint = { nodes: [node("seven", "fetched"), node("half", "fragile"), node("shown", "painter")], wires: [wire("seven", "value", "half", "value"), wire("half", "value", "shown", "value")] };
    expect(evaluateBlueprint(far, kit, files({})).get("shown")).toEqual({ state: "blocked", by: "seven", fetching: "/data/seven.txt" });
  });
  it("runs again only the nodes whose inputs changed, and what follows them", () => {
    const blueprint: Blueprint = {
      nodes: [node("ns", "numbers", { count: 3 }), node("sum", "total"), node("other", "numbers", { count: 1 })],
      wires: [wire("ns", "table", "sum", "table")],
    };
    const first = evaluateBlueprint(blueprint, kit, files({}));
    runs.length = 0;
    const same = evaluateBlueprint(blueprint, kit, files({}), first);
    expect(runs).toEqual([]);
    expect(same.get("sum")).toBe(first.get("sum"));
    const moved = { ...blueprint, nodes: blueprint.nodes.map((each) => (each.id === "ns" ? { ...each, values: { count: 5 } } : each)) };
    evaluateBlueprint(moved, kit, files({}), same);
    expect(runs).toEqual(["numbers", "total"]);
  });

  it("makes what flows into what an input takes, where its type says it can become that", () => {
    const blueprint: Blueprint = { nodes: [node("p", "pairs"), node("sum", "total"), node("k", "dial", { value: "2" })], wires: [wire("p", "pair", "sum", "table"), wire("k", "value", "sum", "times")] };
    expect(done(evaluateBlueprint(blueprint, kit, files({})).get("sum"))?.outputs["sum"]).toBe(60);
  });

  it("refuses a wire between types that cannot meet, in words", () => {
    const blueprint: Blueprint = { nodes: [node("ns", "numbers"), node("half", "fragile")], wires: [wire("ns", "table", "half", "value")] };
    expect(evaluateBlueprint(blueprint, kit, files({})).get("half")).toMatchObject({ state: "failed", message: "a table cannot go into value, which takes a number" });
  });

  it("refuses nodes that wait on each other round in a circle", () => {
    const blueprint: Blueprint = { nodes: [node("a", "fragile"), node("b", "fragile")], wires: [wire("a", "value", "b", "value"), wire("b", "value", "a", "value")] };
    expect(evaluateBlueprint(blueprint, kit, files({})).get("a")).toMatchObject({ state: "failed", message: "it waits on itself, round a circle of wires" });
  });
});

/**
 * A run that cannot answer a node anew — a file on its way, a node before
 * it that fails, a wire taken away — left it with nothing, and the board
 * blanked: a chart gone for as long as a station took to come, a number
 * that said it was fetching when nothing was. What it gave the last time it
 * answered is kept beside why it cannot now, for whoever shows it to show it.
 */
describe("a run that cannot answer a node anew", () => {
  const far: NodeKind = {
    name: "far",
    title: "Far",
    role: "source",
    shelf: "Test",
    summary: "a number kept in a file of its own",
    inputs: [{ name: "at", label: "at", type: "text", initial: "seven" }],
    outputs: [{ name: "value", label: "value", type: "number" }],
    run: ({ at }, { read }) => ({ outputs: { value: Number(read(`/data/${String(at)}.txt`)) } }),
  };
  const farKit = kitOf([numbers, total, fragile, painter, far], coreTypes);
  const chain = (count: number, wired = true): Blueprint => ({
    nodes: [node("ns", "numbers", { count }), node("sum", "total"), node("half", "fragile"), node("shown", "painter")],
    wires: [wire("ns", "table", "sum", "table"), wire("sum", "sum", "half", "value"), ...(wired ? [wire("half", "value", "shown", "value")] : [])],
  });

  it("keeps what it gave the last time it answered, where it fails, is held back or misses a wire", () => {
    const answered = evaluateBlueprint(chain(4), kit, files({}));
    const failing = evaluateBlueprint(chain(2), kit, files({}), answered);
    expect(failing.get("half")).toMatchObject({ state: "failed", was: answered.get("half") });
    expect(failing.get("shown")).toMatchObject({ state: "blocked", by: "half", was: answered.get("shown") });
    expect(evaluateBlueprint(chain(4, false), kit, files({}), answered).get("shown")).toMatchObject({ state: "missing", was: answered.get("shown") });
  });

  it("keeps it through every run that cannot answer it either, and forgets it once it answers again", () => {
    const answered = evaluateBlueprint(chain(4), kit, files({}));
    const failing = evaluateBlueprint(chain(2), kit, files({}), answered);
    const still = evaluateBlueprint(chain(6), kit, files({}), failing);
    expect(still.get("shown")).toMatchObject({ state: "blocked", was: answered.get("shown") });
    expect(evaluateBlueprint(chain(8), kit, files({}), still).get("shown")).not.toHaveProperty("was");
  });

  it("keeps it while a file it now needs is on its way, and so does every node after it", () => {
    const blueprint = (at: string): Blueprint => ({ nodes: [node("v", "far", { at }), node("shown", "painter")], wires: [wire("v", "value", "shown", "value")] });
    const answered = evaluateBlueprint(blueprint("seven"), farKit, files({ "/data/seven.txt": "7" }));
    const fetching = evaluateBlueprint(blueprint("eight"), farKit, files({ "/data/seven.txt": "7" }), answered);
    expect(fetching.get("v")).toEqual({ state: "waiting", path: "/data/eight.txt", was: answered.get("v") });
    expect(fetching.get("shown")).toEqual({ state: "blocked", by: "v", fetching: "/data/eight.txt", was: answered.get("shown") });
  });

  it("keeps nothing of a node that never answered", () => {
    expect(evaluateBlueprint(chain(2), kit, files({}), evaluateBlueprint(chain(2), kit, files({}))).get("shown")).toEqual({ state: "blocked", by: "half" });
  });

  /** A node written again as another kind under the same name, by the text or an agent, kept what the other kind gave: the bars of a picture now drawn as lines. */
  it("keeps nothing a node gave as another kind, written again under the same name", () => {
    const framed: NodeKind = { ...painter, name: "framed", title: "Framed", run: ({ value }) => ({ painting: { html: `<i>${String(value)}</i>` } }) };
    const twoKit = kitOf([numbers, total, fragile, painter, framed], coreTypes);
    const answered = evaluateBlueprint(chain(4), twoKit, files({}));
    const failing = chain(2);
    const rewritten: Blueprint = { ...failing, nodes: failing.nodes.map((each) => (each.id === "shown" ? { ...each, kind: "framed" } : each)) };
    const run = evaluateBlueprint(rewritten, twoKit, files({}), answered);
    expect(run.get("shown")).toEqual({ state: "blocked", by: "half" });
    expect(run.get("half"), "a node of the kind it was").toMatchObject({ state: "failed", was: answered.get("half") });
  });
});

/**
 * A number on the board was handed a trend's change each decade as a bare
 * 5.65, and could say neither its sign nor what it was for: a reader could
 * not tell more such nights from fewer. The node a figure comes from says how
 * it is read, and the run hands that on with it, along its wire.
 */
describe("how a figure is read, handed on along its wire", () => {
  const changing: NodeKind = {
    name: "changing",
    title: "Changing",
    role: "statistic",
    shelf: "Test",
    summary: "a change, for as long as it is told",
    inputs: [
      { name: "by", label: "by", type: "number", initial: 5 },
      { name: "per", label: "per", type: "text", initial: "a decade" },
    ],
    outputs: [
      { name: "value", label: "value", type: "number" },
      { name: "pair", label: "pair", type: "pair" },
    ],
    run: ({ by, per }) => ({ outputs: { value: Number(by), pair: [1, 2] }, changes: { value: { per: String(per), over: "each one" }, pair: { per: String(per), over: "each one" } } }),
  };
  const reading: NodeKind = {
    name: "reading",
    title: "Reading",
    role: "paint",
    shelf: "Test",
    summary: "says a figure as it is to be read",
    inputs: [
      { name: "value", label: "value", type: "number", editor: { kind: "number" } },
      { name: "table", label: "table", type: "table", optional: true },
    ],
    outputs: [],
    run: ({ value }, { changeOf }) => {
      runs.push("reading");
      return { said: `${String(value)} ${changeOf?.("value")?.per ?? "as it is"}; the table ${changeOf?.("table")?.per ?? "as it is"}` };
    },
  };
  const readingKit = kitOf([changing, reading], [...coreTypes, pair]);
  const read = (blueprint: Blueprint, before?: ReturnType<typeof evaluateBlueprint>) => evaluateBlueprint(blueprint, readingKit, files({}), before);
  const wired = (per: string): Blueprint => ({ nodes: [node("c", "changing", { per }), node("r", "reading")], wires: [wire("c", "value", "r", "value")] });

  it("tells a node how what a wire brings it as it is is read, where the node it comes from says, and nothing of what is written on it or made into another type on its way", () => {
    expect(done(read(wired("a decade")).get("r"))?.said).toBe("5 a decade; the table as it is");
    const pairAsTable = wired("a decade");
    expect(done(read({ ...pairAsTable, wires: [...pairAsTable.wires, wire("c", "pair", "r", "table")] }).get("r"))?.said, "a pair made a table on its way").toBe("5 a decade; the table as it is");
    expect(done(read({ nodes: [node("r", "reading", { value: 5 })], wires: [] }).get("r"))?.said).toBe("5 as it is; the table as it is");
  });

  it("runs a node again where how its figure is read changed, though the figure did not, and not where neither did", () => {
    const first = read(wired("a decade"));
    runs.length = 0;
    expect(done(read(wired("a decade"), first).get("r"))?.said).toBe("5 a decade; the table as it is");
    expect(runs).toEqual([]);
    expect(done(read(wired("a year"), first).get("r"))?.said).toBe("5 a year; the table as it is");
    expect(runs).toEqual(["reading"]);
  });
});

/**
 * Torrid nights, counted with the threshold moved to 22, are no longer the
 * daily minimum at least 25 °C that the list of kinds says they are: only
 * the node that counted them knows what it took them to be.
 */
describe("what a node says the values it was handed meant", () => {
  it("is kept with what it gave, for whatever shows one of them to say it so, and nothing where it says nothing", () => {
    const meaning: NodeKind = {
      name: "meaning",
      title: "Meaning",
      role: "source",
      shelf: "Test",
      summary: "says what it took its kind to be",
      inputs: [{ name: "kind", label: "kind", type: "text", initial: "hot" }],
      outputs: [{ name: "n", label: "n", type: "number" }],
      run: ({ kind }) => ({ outputs: { n: 1 }, ...(kind === "hot" && { means: { kind: "at least 22" } }) }),
    };
    const ran = (kind: string) => done(evaluateBlueprint({ nodes: [node("m", "meaning", { kind })], wires: [] }, kitOf([meaning], coreTypes), files({})).get("m"));
    expect(ran("hot")?.means).toEqual({ kind: "at least 22" });
    expect(ran("cold")).not.toHaveProperty("means");
  });
});
