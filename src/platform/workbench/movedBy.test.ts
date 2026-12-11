import { describe, expect, it } from "vitest";
import { aKit } from "../blueprint/aKit";
import { evaluateBlueprint } from "../blueprint/run/evaluateBlueprint";
import { parseBlueprint } from "../blueprint/text/parseBlueprint";
import { movedBy } from "./movedBy";

const blueprintOf = (text: string) => parseBlueprint(text, aKit).blueprint;

/** Whether the edit from one text to the other, and its run, moved the answer by the step. */
const moved = (step: string, answer: string, from: string, to: string) => movedBy(step, answer, blueprintOf(from), blueprintOf(to), evaluateBlueprint(blueprintOf(to), aKit, { read: () => "" }));

/** A filter put in before a picture, keeping every row until a value is chosen on it, as the canvas puts one in. */
const PUT_IN = 'n = nights\nsome = keep table: n column: year\nbars "Nights a year" table: some';
const CHOSEN = PUT_IN.replace("column: year", "column: year is: at-least value: 2002");
const WORKED = 'n = nights\ntwice = formula table: n name: twice formula: "nights * 2"\nbars "Nights a year" table: twice';

describe("whether an answer an edit moved was moved by a step of the reader's own", () => {
  it("is so where the edit was of the step, on the way to the answer, and the step gives on what it was not handed", () => {
    expect(moved("some", "bars", PUT_IN, CHOSEN)).toBe(true);
    expect(moved("some", "bars", 'n = nights\nsome = keep table: n column: year is: at-least value: 2002\nbars "Nights a year" table: n', CHOSEN), "wired in").toBe(true);
  });

  it("is so where the edit was of the answer, or of a node between them, set on what the step worked out", () => {
    expect(moved("twice", "bars", WORKED, WORKED.replace("table: twice", "table: twice y: twice"))).toBe(true);
    const between = (kept: string) => `n = nights\ntwice = formula table: n name: twice formula: "nights * 2"\nsome = keep table: twice column: twice${kept}\nbars "Nights a year" table: some`;
    expect(moved("twice", "bars", between(""), between(" is: at-least value: 24"))).toBe(true);
  });

  it("is not so of a step that gives on the very rows it was handed, as a filter does until a value is chosen on it, however the answer after it moved", () => {
    expect(moved("some", "bars", PUT_IN, PUT_IN.replace("table: some", "table: some y: year"))).toBe(false);
  });

  it("is not so where the edit was of a node before the step, a dial turned or a source written, though the answer moved through it", () => {
    const dialled = (from: number) => `from = dial "From" value: ${from}\nn = nights from: from\nsome = keep table: n column: year is: at-least value: 2002\nbars "Nights a year" table: some`;
    expect(moved("some", "bars", dialled(2000), dialled(1999))).toBe(false);
    expect(moved("some", "bars", CHOSEN, CHOSEN.replace("n = nights", "n = nights from: 1999"))).toBe(false);
  });

  it("is not so of a step that does not reach the answer, that did not run, or that gives on nothing, as a picture does", () => {
    expect(moved("some", "bars", PUT_IN, CHOSEN.replace("table: some", "table: n")), "beside it").toBe(false);
    expect(moved("some", "bars", PUT_IN, PUT_IN.replace("column: year", "column: rain")), "failing").toBe(false);
    expect(moved("bars", "bars", PUT_IN, PUT_IN.replace("table: some", "table: some y: year")), "a picture").toBe(false);
  });
});
