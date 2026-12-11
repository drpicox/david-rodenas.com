import { describe, expect, it } from "vitest";
import { aKit } from "../../platform/blueprint/aKit";
import { parseBlueprint } from "../../platform/blueprint/text/parseBlueprint";
import { usesOf } from "./usesOf";

const uses = (lines: readonly string[], id: string) => usesOf(parseBlueprint(lines.join("\n"), aKit).blueprint, aKit, id);
/** What each input can take, said as step.output. */
const said = (found: ReturnType<typeof uses>) => Object.fromEntries(found.map((use) => [use.input, use.from.map((from) => `${from.node}.${from.pin}`)]));

const NIGHTS = [
  'station = dial "Place" value: X4',
  "n = nights place: station",
  'bars "Nights a year" table: n line: fit.line',
  'whole = keep "From 2001" table: n column: year is: at-least value: 2001',
  "fit = trend table: whole y: nights",
  'readout "Each decade" value: fit.per-ten',
];

describe("where a step can take what it works on from", () => {
  it("is, for each table it works on, every step above it that gives one, in the order they stand", () => {
    expect(said(uses(NIGHTS, "fit"))).toEqual({ table: ["n.table", "whole.table"] });
  });

  it("is, for a picture's fitted line, the lines the steps above it fit, and for a number, their figures", () => {
    expect(said(uses(NIGHTS, "bars"))).toEqual({ table: ["n.table", "whole.table"], line: ["fit.line"] });
    expect(said(uses(NIGHTS, "readout"))).toEqual({ value: ["fit.per-ten", "fit.slope", "fit.change"] });
  });

  it("is never a step below it, nor itself, so that no circle can be made: the first step can take nothing, and the years kept only the nights", () => {
    expect(said(uses(NIGHTS, "whole"))).toEqual({ table: ["n.table"] });
    expect(said(uses(NIGHTS, "n"))).toEqual({ from: [] });
  });

  it("is never a step it hands something to, wherever that stands, even round a circle of wires the text already made", () => {
    expect(said(uses(["n = nights", "a = keep table: b", "b = keep table: a"], "b"))).toEqual({ table: ["n.table"] });
  });

  it("is nothing for a node of a kind there is none of, nor for one that is not there", () => {
    expect(uses(["n = nights", "x = nosuchkind table: n"], "x")).toEqual([]);
    expect(uses(NIGHTS, "gone")).toEqual([]);
  });
});
