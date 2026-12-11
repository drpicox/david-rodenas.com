import { describe, expect, it } from "vitest";
import { ROW_TESTS, type RowTest } from "./ROW_TESTS";
import { rowTestOf } from "./rowTestOf";

describe("the test a filter's name for it means", () => {
  it("is the test of that name, however the name came: written in the text, chosen at a bench, or handed by a dial", () => {
    expect(rowTestOf("at-least")).toBe(ROW_TESTS["at-least"]);
    expect(rowTestOf("between")?.label).toBe("is between");
  });

  it("is none for a name there is no test of, nor for a name every object answers to, which a test looked up by its name alone would find", () => {
    for (const name of ["near", "Equals", "", "toString", "constructor", "__proto__", "hasOwnProperty"]) expect(rowTestOf(name), name).toBeUndefined();
  });

  it("is none for what is no name at all", () => {
    for (const name of [undefined, null, 3, true]) expect(rowTestOf(name), String(name)).toBeUndefined();
  });

  /**
   * The names are a closed list the compiler knows, so that a name the code
   * itself writes — the test a filter starts at, the one the next step offers,
   * the one a filter given another column asks — is a test there is, or the
   * code does not build: the line below is held to be refused by the type
   * check, and building fails the day it is not.
   */
  it("is one of a closed list the compiler knows: a name written in the code that is no test does not build", () => {
    // @ts-expect-error: there is no test called equal, only equals
    const misspelt: RowTest = "equal";
    expect(rowTestOf(misspelt)).toBeUndefined();
  });
});
