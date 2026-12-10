import { describe, expect, it } from "vitest";
import { turnEndedRedSaid } from "./turnEndedRedSaid";

const RED = "The type check is red:\nsrc/main.ts(3,7): error TS2322: Type 'string' is not assignable to type 'number'.\nmore";

describe("what the person is told when the end of a turn is let through red", () => {
  it("says the turn ended red, and what was red, when the same red was held twice", () => {
    const said = turnEndedRedSaid("the same red held twice", RED);
    expect(said).toContain("The turn ended with what it leaves uncommitted red");
    expect(said).toContain("held twice");
    expect(said).toContain("The type check is red: src/main.ts(3,7): error TS2322");
    expect(said).not.toContain("more");
  });

  it("says the turn ended red without saying what, when what was red is no longer remembered", () => {
    expect(turnEndedRedSaid("the same red held twice", undefined)).toContain("The turn ended with what it leaves uncommitted red");
  });

  it("says the turn ended unchecked, and may be red, when the prompt's turn was held three times: what it leaves now was not checked", () => {
    const said = turnEndedRedSaid("the prompt held three times", RED);
    expect(said).toContain("was not checked");
    expect(said).toContain("may be red");
    expect(said).not.toContain("TS2322");
  });
});
