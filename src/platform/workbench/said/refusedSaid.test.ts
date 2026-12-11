import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Blueprint, Wire } from "../../blueprint/Blueprint";
import { parseBlueprint } from "../../blueprint/text/parseBlueprint";
import { wireRefused } from "../../blueprint/edits/wireRefused";
import type { Vocabulary } from "../../plugin/Vocabulary";
import { refusedSaid } from "./refusedSaid";
import { workbenchSaid } from "./workbenchSaid";

const blueprint: Blueprint = parseBlueprint('n = nights\nd = dial value: 3\nt = trend table: n\nr = readout "Slope" value: t.per-ten', aKit).blueprint;
const wire = (from: string, out: string, to: string, into: string): Wire => ({ from: { node: from, pin: out }, to: { node: to, pin: into } });
const BOXES = { node: { a: "a box", one: "box", many: "boxes" }, wire: { a: "a connection", one: "connection", many: "connections", verb: "connect", done: "connected", from: "to", into: "to", outOf: "from" }, dial: { a: "a setting", one: "setting", many: "settings", verb: "set", does: "sets", done: "set", asNode: "a Setting box" } };
const boxes = workbenchSaid.in({ ...BOXES, input: { a: "a setting", one: "setting", many: "settings" }, output: { a: "an answer", one: "answer", many: "answers" }, pin: { a: "a dot", one: "dot", many: "dots" }, canvas: { one: "drawing", the: "the drawing", on: "in the drawing" }, board: { one: "answers", the: "the answers", on: "among the answers" }, plainTitles: true } satisfies Vocabulary);

describe("why a wire a hand draws cannot be, as a bench says it", () => {
  const refusals = [wire("t", "slope", "t", "from"), wire("n", "table", "d", "value"), wire("n", "table", "r", "value"), wire("r", "value", "n", "from")];

  it("is, in the canvas's own words, what the blueprint says, and nothing where the wire can be", () => {
    for (const each of refusals) expect(refusedSaid(blueprint, aKit, each, workbenchSaid)).toBe(wireRefused(blueprint, aKit, each));
    expect(refusedSaid(blueprint, aKit, wire("d", "value", "n", "from"), workbenchSaid)).toBeNull();
  });

  it("names a node fed by itself, and a dial, which takes no wire, in the words it is told; the rest in the blueprint's, which name none", () => {
    expect(refusedSaid(blueprint, aKit, refusals[0] as Wire, boxes)).toBe("a box cannot feed itself");
    expect(refusedSaid(blueprint, aKit, refusals[1] as Wire, boxes), "a dial, which is not one of the settings a wire goes into").toBe("a Setting box is set by hand, and takes no connection");
    expect(refusedSaid(blueprint, aKit, refusals[2] as Wire, boxes)).toBe(wireRefused(blueprint, aKit, refusals[2] as Wire));
  });
});
