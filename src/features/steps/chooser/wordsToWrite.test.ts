import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { wordsToWrite } from "./wordsToWrite";

const kindOf = (name: string) => {
  const kind = aKit.kinds.get(name);
  if (!kind) throw new Error(`no kind ${name}`);
  return kind;
};

describe("the words a step asks a reader to write before it can run", () => {
  it("are a formula's, asked by the step's sentence as far as them, with what may be written there", () => {
    expect(wordsToWrite(kindOf("formula"), aKit.types, {})).toEqual({
      pin: "formula",
      asks: "Add a column called result, worked out as",
      hint: "the names of columns, numbers, + - * / ^, brackets, and abs sqrt log log10 exp round min max",
    });
  });

  it("are none where the words are written already, where a step does without them, or where it asks for none", () => {
    expect(wordsToWrite(kindOf("formula"), aKit.types, { formula: "nights * 2" })).toBeNull();
    expect(wordsToWrite(kindOf("join"), aKit.types, {})).toBeNull();
    expect(wordsToWrite(kindOf("keep"), aKit.types, { column: "year" })).toBeNull();
  });
});
