import { describe, expect, it } from "vitest";
import { aKit } from "../../platform/blueprint/aKit";
import { evaluateBlueprint } from "../../platform/blueprint/evaluateBlueprint";
import { parseBlueprint } from "../../platform/blueprint/parseBlueprint";
import { holdsOf } from "./holdsOf";
import { knownAs } from "./knownAs";

/** A blueprint run with the made-up nights, and what each input of one of its steps holds, said. */
function holds(lines: readonly string[], id: string, run = true): Record<string, string> {
  const { blueprint } = parseBlueprint(lines.join("\n"), aKit);
  const node = blueprint.nodes.find((each) => each.id === id);
  if (!node) throw new Error(`no ${id}`);
  return holdsOf(node, blueprint, aKit, run ? evaluateBlueprint(blueprint, aKit, { read: () => "" }) : new Map(), () => "", (step) => knownAs(blueprint, aKit, step));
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

  it("says where a table comes from by the title of the step it comes from, or else by what its kind is called", () => {
    expect(holds(["n = nights", "k = keep table: n column: year is: at-least value: 2002"], "k")).toMatchObject({ table: "Nights", column: "year", value: "2002" });
    expect(holds(['n = nights "Hot ones"', "k = keep table: n column: year is: at-least value: 2002"], "k")).toMatchObject({ table: "Hot ones" });
  });

  it("says the step a line comes from by the name it is called by, as the rest of the list calls it: a trend with no title of its own, by the figure of the board it works out", () => {
    const lines = ["n = nights", 'lines "The nights" table: n line: fit.line', "fit = trend table: n y: nights", 'readout "Each decade" value: fit.per-ten'];
    expect(holds(lines, "lines")).toMatchObject({ table: "Nights", line: "Each decade" });
    expect(holds([...lines.slice(0, 2), 'fit = trend "Decade slope" table: n y: nights', lines[3] ?? ""], "lines")).toMatchObject({ line: "Decade slope" });
  });

  it("says the two ends of a stretch joined, as a sentence says them", () => {
    expect(holds(["n = nights", "k = keep table: n column: year is: between value: \"2001 2003\""], "k")).toMatchObject({ value: "2001 and 2003" });
  });

  it("says a yes by what the input is called, and a no by nothing, so that a sentence says only what is so", () => {
    expect(holds(["n = nights", "s = scatter table: n x: year y: nights"], "s")).toMatchObject({ fit: "fitted line" });
    expect(holds(["n = nights", "s = scatter table: n x: year y: nights fit: false"], "s")).toMatchObject({ fit: "" });
  });

  it("says nothing of an input of a step that has not run, nor of a kind there is none of", () => {
    expect(holds(["n = nights place: X4"], "n", false)).toEqual({ from: "", place: "" });
    expect(holds(["n = nowhere"], "n")).toEqual({});
  });
});
