import { describe, expect, it } from "vitest";
import { aKit } from "../../platform/blueprint/aKit";
import { parseBlueprint } from "../../platform/blueprint/text/parseBlueprint";
import { looseEndsOf } from "./looseEndsOf";

const of = (lines: readonly string[], answer: string) => [...looseEndsOf(parseBlueprint(lines.join("\n"), aKit).blueprint, aKit, answer)].sort();

/** The first example as a reader may leave it: a summary put in after the nights, a filter handed to none of what read them, a step after it, and a dial that turns nothing. */
const NIGHTS = [
  'station = dial "Place" value: X4',
  "n = nights place: station",
  'bars "Nights a year" table: n line: fit.line',
  'whole = keep "From 2001" table: n column: year is: at-least value: 2001',
  "fit = trend table: whole y: nights",
  'readout "Each decade" value: fit.per-ten',
  "mean = summary table: n",
  "late = keep table: n column: year is: at-least value: 2003",
  "most = summary table: late",
  "lone = dial value: 3",
];

describe("the steps that stand on what makes an answer and make none", () => {
  it("are those after one of its steps, however far on, that change no answer: a summary after the nights, a filter none reads and a summary after it, under each answer the nights make; never a dial that turns nothing", () => {
    expect(of(NIGHTS, "readout")).toEqual(["late", "mean", "most"]);
    expect(of(NIGHTS, "bars")).toEqual(["late", "mean", "most"]);
  });

  it("are only those read straight after its own steps, so that what each reads is read there too: a summary of the years kept stands under Each decade, which stands on them, and not under a chart of the nights alone", () => {
    const lines = ["n = nights", 'bars "Nights a year" table: n', "whole = keep table: n column: year is: at-least value: 2001", "fit = trend table: whole y: nights", 'readout "Each decade" value: fit.per-ten', "kept = summary table: whole"];
    expect([of(lines, "readout"), of(lines, "bars")]).toEqual([["kept"], []]);
  });

  it("are, of a step that reads the steps of two answers, under each: a join of two places' nights stands under both their charts", () => {
    const lines = ["n = nights", "m = nights place: X4", 'here = bars "Badalona" table: n', 'there = bars "el Raval" table: m', "both = join left: n right: m"];
    expect([of(lines, "here"), of(lines, "there")]).toEqual([["both"], ["both"]]);
  });

  it("are none where every step makes an answer, nor where nothing paints, as nothing then changes one, nor for an answer that is not there", () => {
    expect(of(NIGHTS.slice(0, 6), "readout")).toEqual([]);
    expect(of(["n = nights", "mean = summary table: n"], "mean")).toEqual([]);
    expect(of(NIGHTS, "gone")).toEqual([]);
  });
});
