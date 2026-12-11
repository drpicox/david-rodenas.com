import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { coreNodes } from "../../../platform/blueprint/coreNodes";
import { coreTypes } from "../../../platform/blueprint/coreTypes";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { kitOf } from "../../../platform/blueprint/kitOf";
import type { NodeKind } from "../../../platform/blueprint/NodeKind";
import { Pending } from "../../../platform/blueprint/Pending";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { offerTried } from "./offerTried";

const blueprintOf = (...lines: string[]) => parseBlueprint(lines.join("\n"), aKit).blueprint;
const ran = (blueprint: ReturnType<typeof blueprintOf>) => evaluateBlueprint(blueprint, aKit, { read: () => "" });
const titleOf = (id: string) => `step ${id}`;

/** A row a year, the nights each had, and the straight line through them, as One season ends. */
const YEARS = ["n = nights", "years = group table: n by: year how: mean value: nights"];
const AFTER = ["fit = trend table: years y: nights", 'readout "Each decade" value: fit.per-ten'];
const BEFORE = ran(blueprintOf(...YEARS, ...AFTER));

describe("what an offer would do, tried before it is put in", () => {
  it("is what its step would give, said briefly, as a list of values says what each would keep", () => {
    const next = blueprintOf(...YEARS, "k = keep table: years column: year is: at-least value: 2002", "fit = trend table: k y: nights", 'readout "Each decade" value: fit.per-ten');
    expect(offerTried(next, aKit, BEFORE, "k", titleOf)).toEqual({ gives: "keeps 3 of 5 years" });
  });

  it("is why it cannot come there, where its own step cannot run on the rows it would be handed: no month to take a season's mean of", () => {
    const next = blueprintOf(...YEARS, "s = season table: years", "fit = trend table: s y: nights", 'readout "Each decade" value: fit.per-ten');
    expect(offerTried(next, aKit, BEFORE, "s", titleOf)).toEqual({ cannot: "by: the table has no column month — it has year, nights, rows" });
  });

  it("is why it cannot come there, where a step that answers now would then fail on what it hands on, by the name it is known by", () => {
    const before = ran(blueprintOf("n = nights", "k = keep table: n column: nights is: at-least value: 12", "fit = trend table: k y: nights"));
    const next = blueprintOf("n = nights", "g = group table: n by: year how: count", "k = keep table: g column: nights is: at-least value: 12", "fit = trend table: k y: nights");
    expect(offerTried(next, aKit, before, "g", titleOf)).toEqual({ cannot: expect.stringMatching(/^step k would then fail: column: the table has no column nights/) });
  });

  it("is nothing where it cannot be told yet: after a step that cannot answer itself, or one waiting for a file, which is never fetched for it", () => {
    const failing = ["n = nights", "years = group table: n by: nope how: mean value: nights"];
    const before = ran(blueprintOf(...failing));
    expect(offerTried(blueprintOf(...failing, "k = keep table: years column: year is: at-least value: 2002"), aKit, before, "k", titleOf)).toBeNull();
    const fileNode: NodeKind = { name: "file", title: "A file", role: "source", shelf: "Test", summary: "rows read from a file", inputs: [], outputs: [{ name: "table", label: "table", type: "table" }], run: (_, context) => ({ outputs: { table: JSON.parse(context.read("rows.json")) } }) };
    const kit = kitOf([...coreNodes, fileNode], coreTypes);
    const coming = evaluateBlueprint(parseBlueprint("f = file", kit).blueprint, kit, { read: (path) => { throw new Pending(path); } });
    expect(offerTried(parseBlueprint("f = file\nk = keep table: f column: year is: at-least value: 2002", kit).blueprint, kit, coming, "k", titleOf)).toBeNull();
  });
});
