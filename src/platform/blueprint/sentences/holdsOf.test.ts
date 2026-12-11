import { describe, expect, it } from "vitest";
import { aKit } from "../aKit";
import { evaluateBlueprint } from "../run/evaluateBlueprint";
import { parseBlueprint } from "../text/parseBlueprint";
import { holdsOf } from "./holdsOf";

/** A step called by its name in the blueprint, in capitals, as no bench calls it: what calls a step is the bench's. */
const named = (id: string) => id.toUpperCase();

/** A blueprint run with the made-up nights, and what each input of one of its steps holds, said. */
function holds(lines: readonly string[], id: string, run = true): Record<string, string> {
  const { blueprint } = parseBlueprint(lines.join("\n"), aKit);
  const node = blueprint.nodes.find((each) => each.id === id);
  if (!node) throw new Error(`no ${id}`);
  return holdsOf(node, blueprint, aKit, run ? evaluateBlueprint(blueprint, aKit, { read: () => "" }) : new Map(), () => "", named);
}

/** What each input of one step holds as an edit writes it, said before the run it starts: the blueprint as it was run, and then as it is written; or never run. */
function written(was: readonly string[] | null, now: readonly string[], id: string): Record<string, string> {
  const ran = was ? evaluateBlueprint(parseBlueprint(was.join("\n"), aKit).blueprint, aKit, { read: () => "" }) : new Map();
  const { blueprint } = parseBlueprint(now.join("\n"), aKit);
  const node = blueprint.nodes.find((each) => each.id === id);
  if (!node) throw new Error(`no ${id}`);
  return holdsOf(node, blueprint, aKit, ran, () => "", named, true);
}

describe("what each input of a step holds, said as a reader reads it in the step's sentence", () => {
  it("says a choice by its name, and a number as it is written", () => {
    expect(holds(["n = nights place: X4 from: 2001"], "n")).toEqual({ from: "2001", place: "el Raval" });
  });

  it("says what a dial hands a step as the step reads it: a station by its name, not its code", () => {
    expect(holds(['place = dial "Station" value: X4', "n = nights place: place"], "n")).toMatchObject({ place: "el Raval" });
  });

  it("says what the step settled on itself where nothing is written: the column a trend runs along", () => {
    expect(holds(["n = nights", "fit = trend table: n y: nights"], "fit")).toMatchObject({ y: "nights", x: "year" });
  });

  it("says the step a table or a line comes from by the name the bench that asks calls it by, whatever its title", () => {
    expect(holds(["n = nights", "k = keep table: n column: year is: at-least value: 2002"], "k")).toMatchObject({ table: "N", column: "year", value: "2002" });
    const lines = ['n = nights "Hot ones"', 'lines "The nights" table: n line: fit.line', "fit = trend table: n y: nights"];
    expect(holds(lines, "lines")).toMatchObject({ table: "N", line: "FIT" });
  });

  it("says the two ends of a stretch joined, as a sentence says them", () => {
    expect(holds(["n = nights", "k = keep table: n column: year is: between value: \"2001 2003\""], "k")).toMatchObject({ value: "2001 and 2003" });
  });

  it("says a yes by what the input is called, and a no by nothing, so that a sentence says only what is so", () => {
    expect(holds(["n = nights", "s = scatter table: n x: year y: nights"], "s")).toMatchObject({ fit: "fitted line" });
    expect(holds(["n = nights", "s = scatter table: n x: year y: nights fit: false"], "s")).toMatchObject({ fit: "" });
  });

  it("says nothing of the value of a filter whose test asks for none, which no run reads", () => {
    expect(holds(["n = nights", "k = keep table: n column: year is: has-a-value value: 2002"], "k")).toMatchObject({ is: "has a value", value: "" });
    expect(holds(["n = nights", "k = keep table: n column: year is: equals value: 2002"], "k")).toMatchObject({ value: "2002" });
  });

  /** What the review of the blueprints' words found: Undo said a value written on a filter by its row, since its sentence said what the last run had read, not what had just been written. */
  it("says, where asked, what is written on a step as written, before any run has read it, a test by its name and a value as the next run will hand it; what the step settled on itself, as the last run left it", () => {
    const was = ["n = nights", "k = keep table: n is: at-least value: 2002"];
    expect(written(was, ["n = nights", "k = keep table: n is: at-least value: 2010"], "k"), "a value written").toEqual({ table: "N", column: "year", is: "is at least", value: "2010" });
    expect(written(was, ["n = nights", "k = keep table: n is: is-empty value: 2002"], "k"), "a test chosen that asks for no value").toMatchObject({ is: "is empty", value: "" });
    expect(written(null, ["n = nights place: X4 from: 2001"], "n"), "never run").toEqual({ from: "2001", place: "el Raval" });
    expect(written(null, ["n = nights", "fit = trend table: n y: nights"], "fit"), "what only a run settles").toEqual({ table: "N", y: "nights", x: "" });
  });

  /** What the review of Undo's sentences found: a filter given another column sets its dial in the same edit, and its value was said as the dial handed it before, at least summer. */
  it("says, where asked, what a dial hands a step as written on the dial, which the same edit may have set: a dial hands on what is written on it", () => {
    const was = ['d = dial "From" value: 2001', "n = nights", "k = keep table: n column: year is: at-least value: d"];
    expect(written(was, ['d = dial "From" value: 2003', "n = nights", "k = keep table: n column: year is: at-least value: d"], "k")).toMatchObject({ is: "is at least", value: "2003" });
    expect(written(was, ['d = dial "From"', "n = nights", "k = keep table: n column: year is: at-least value: d"], "k"), "a dial with nothing written on it hands what it starts with").toMatchObject({ value: "0" });
    expect(holds(was, "k"), "asked for what the last run handed").toMatchObject({ value: "2001" });
  });

  it("says, where asked, a value by what the inputs as written ask of it: the stretch a dial hands a filter whose test now asks for one value, as written, and not as the two ends the test asked for before", () => {
    const was = ['d = dial "Years" value: "2001 2003"', "n = nights", "k = keep table: n column: year is: between value: d"];
    expect(written(was, ['d = dial "Years" value: "2001 2003"', "n = nights", "k = keep table: n column: year is: equals value: d"], "k")).toMatchObject({ is: "equals", value: "2001 2003" });
  });

  it("says, where asked, a value by the column it is put to now, as the step shows it there: a number by a real minus sign among numbers, which among words it was not", () => {
    const table = 'mine = your-data text: "name, value\\nA, -2\\nB, 3"';
    const was = [table, "k = keep table: mine column: name is: equals value: A"];
    expect(written(was, [table, "k = keep table: mine column: value is: at-least value: -2"], "k")).toMatchObject({ column: "value", value: "−2" });
  });

  it("says, where asked, a value by the test written on it now, though the last run of it failed, put to a test there is none of", () => {
    const was = ["n = nights", "k = keep table: n column: year is: nonesuch value: 2001"];
    expect(written(was, ["n = nights", "k = keep table: n column: year is: between value: 2001"], "k")).toMatchObject({ is: "is between", value: "2001 and 2004" });
  });

  it("says, where asked, what a step starts with where nothing is written on it, as the next run will hand it, though no run has yet", () => {
    expect(written(null, ["n = nights", "k = keep table: n column: year value: 2001"], "k")).toMatchObject({ is: "equals", value: "2001" });
  });

  /** What the review of Undo's sentences found: Keep the rows where year is between 2015, where the step showed from 2015 to 2025, and kept so. */
  it("says a stretch with one end written by the two ends the step shows: the end not written at the last of the column's values, which keeps the same rows", () => {
    expect(holds(["n = nights", "k = keep table: n column: year is: between value: 2001"], "k")).toMatchObject({ value: "2001 and 2004" });
    expect(written(["n = nights", "k = keep table: n column: year is: at-least value: 2001"], ["n = nights", "k = keep table: n column: year is: between value: 2001"], "k"), "its test just chosen").toMatchObject({ is: "is between", value: "2001 and 2004" });
    expect(holds(["n = nights", 'k = keep table: n column: year is: between value: "2001 2002 2003"'], "k"), "and of more, the two the filter reads").toMatchObject({ value: "2001 and 2002" });
    const less = ["n = nights", 'f = formula table: n name: less formula: "nights - 14"'];
    expect(holds([...less, 'k = keep table: f column: less is: between value: "-2 2"'], "k"), "each end as the list it is chosen from says it, with a real minus sign").toMatchObject({ value: "−2 and 2" });
  });

  it("says nothing of an input of a step that has not run, nor of a kind there is none of", () => {
    expect(holds(["n = nights place: X4"], "n", false)).toEqual({ from: "", place: "" });
    expect(holds(["n = nowhere"], "n")).toEqual({});
  });
});
