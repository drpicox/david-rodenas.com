import { describe, expect, it } from "vitest";
import { changedOf } from "./changedOf";
import type { Done, Evaluation, NodeResult } from "../Evaluation";
import type { Table } from "../Table";

const nights = (...counts: number[]): Table => ({
  columns: [{ name: "year", kind: "number", key: true }, { name: "nights", kind: "number" }],
  rows: counts.map((nights, at) => ({ year: 2000 + at, nights })),
});
const done = (more: Partial<Done> = {}): Done => ({ state: "done", inputs: {}, outputs: {}, settled: {}, said: "", key: [], ...more });
const run = (results: Readonly<Record<string, NodeResult>>): Evaluation => new Map(Object.entries(results));

describe("what changed from one run of a blueprint to the next", () => {
  it("is nothing of a node the run kept as it was, nor of one that ran again and gave what it gave: rows the same, cell for cell, a picture drawn the same", () => {
    const kept = done({ outputs: { table: nights(10, 12) }, said: "2 rows" });
    const before = run({ n: kept, bars: done({ painting: { html: "<svg>2</svg>", caption: "2 bars" } }), fit: done({ outputs: { line: { x: "year", y: "nights", slope: 2, intercept: 0, from: 2000, to: 2001 } } }) });
    const after = run({ n: kept, bars: done({ painting: { html: "<svg>2</svg>", caption: "2 bars" } }), fit: done({ outputs: { line: { x: "year", y: "nights", slope: 2, intercept: 0, from: 2000, to: 2001 } } }) });
    expect([...changedOf(before, after)]).toEqual([]);
    expect([...changedOf(before, run({ ...Object.fromEntries(after), n: done({ outputs: { table: nights(10, 12) }, said: "2 rows" }) }))], "another table of the same rows").toEqual([]);
    const reordered = { ...nights(10, 12), rows: nights(10, 12).rows.map(({ year, nights }) => ({ nights, year })) };
    expect([...changedOf(before, run({ ...Object.fromEntries(after), n: done({ outputs: { table: reordered }, said: "2 rows" }) }))], "the same rows, each written in another order").toEqual([]);
  });

  it("is every node whose answer a reader could tell apart: other rows under the same words, other words, another picture, another figure, other words under it", () => {
    const before = run({ n: done({ outputs: { table: nights(10, 12) }, said: "2 rows" }), r: done({ said: "+5.65", painting: { html: "<b>+5.65</b>" } }), b: done({ painting: { html: "<svg/>", caption: "bars" } }) });
    expect([...changedOf(before, run({ ...Object.fromEntries(before), n: done({ outputs: { table: nights(10, 13) }, said: "2 rows" }) }))], "other rows, said the same").toEqual(["n"]);
    expect([...changedOf(before, run({ ...Object.fromEntries(before), r: done({ said: "+16.53", painting: { html: "<b>+16.53</b>" } }) }))]).toEqual(["r"]);
    expect([...changedOf(before, run({ ...Object.fromEntries(before), b: done({ painting: { html: "<svg/>", caption: "bars", words: "mine" } }) }))], "words of a reader's own under it").toEqual(["b"]);
    expect([...changedOf(before, run({ ...Object.fromEntries(before), r: done({ said: "+5.65", painting: { html: "<b>+5.65</b>" }, outputs: { value: 5.65 } }) }))], "something given that was not").toEqual(["r"]);
    expect([...changedOf(before, run({ ...Object.fromEntries(before), b: done({ painting: { html: "<svg/>", caption: "bars" }, settled: { y: "nights" } }) }))], "a column it chose itself").toEqual(["b"]);
  });

  it("is a node that gives what cannot be written out, unless it gives the very same thing", () => {
    const looped: Record<string, unknown> = {};
    looped["self"] = looped;
    const giving = done({ outputs: { value: looped } });
    expect([...changedOf(run({ x: giving }), run({ x: done({ outputs: { value: looped } }) }))], "the same thing").toEqual([]);
    expect([...changedOf(run({ x: giving }), run({ x: done({ outputs: { value: { self: looped } } }) }))]).toEqual(["x"]);
  });

  it("is a node that can no longer answer, or that answers again, or fails otherwise; and not one that fails as it did", () => {
    const answered = done({ said: "+5.65" });
    const failing = (message: string): NodeResult => ({ state: "failed", inputs: {}, message, key: [], was: answered });
    const before = run({ fit: answered, r: answered });
    expect([...changedOf(before, run({ fit: failing("only one year"), r: { state: "blocked", by: "fit", was: answered } }))]).toEqual(["fit", "r"]);
    expect([...changedOf(run({ fit: failing("only one year") }), run({ fit: answered }))]).toEqual(["fit"]);
    expect([...changedOf(run({ fit: failing("only one year") }), run({ fit: failing("no year") }))]).toEqual(["fit"]);
    expect([...changedOf(run({ fit: failing("only one year") }), run({ fit: failing("only one year") }))]).toEqual([]);
    const keptOther: NodeResult = { state: "failed", inputs: {}, message: "only one year", key: [], was: done({ said: "+20" }) };
    expect([...changedOf(run({ fit: failing("only one year") }), run({ fit: keptOther }))], "failing as it did, whatever it kept from before").toEqual([]);
    expect([...changedOf(run({ r: { state: "blocked", by: "fit" } }), run({ r: { state: "blocked", by: "fit" } }))]).toEqual([]);
    expect([...changedOf(run({ m: { state: "missing", pins: ["table"] } }), run({ m: { state: "missing", pins: ["table"] } }))]).toEqual([]);
    expect([...changedOf(run({ m: { state: "missing", pins: ["table"] } }), run({ m: { state: "missing", pins: ["table", "x"] } }))]).toEqual(["m"]);
  });

  it("is not yet a node waiting for a file, nor one held back by it: neither has an answer to tell apart until the file has come", () => {
    const before = run({ days: done({ outputs: { table: nights(10) } }), r: done({ said: "+5.65" }) });
    expect([...changedOf(before, run({ days: { state: "waiting", path: "/data/x.json" }, r: { state: "blocked", by: "days", fetching: "/data/x.json" } }))]).toEqual([]);
  });

  it("is a node new to the blueprint, once there was a run before to set it against; and nothing, where there was none", () => {
    const before = run({ n: done({ said: "1 row" }) });
    expect([...changedOf(before, run({ n: before.get("n")!, bars: done({ painting: { html: "<svg/>" } }) }))]).toEqual(["bars"]);
    expect([...changedOf(new Map(), run({ n: done({ said: "1 row" }) }))]).toEqual([]);
  });
});
