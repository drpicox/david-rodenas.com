import { describe, expect, it } from "vitest";
import { holdsWords } from "./holdsWords";
import type { InputPin } from "../NodeKind";

const pin = (editor: InputPin["editor"]): InputPin => ({ name: "y", label: "height", type: "text", ...(editor && { editor }) });

describe("an input that holds words of its own, where a name written on it is those words", () => {
  it("names a column of a table, or takes words a reader writes, on one line or on several", () => {
    expect([pin({ kind: "column", of: "table" }), pin({ kind: "text" }), pin({ kind: "text", lines: 4, pasted: true })].map(holdsWords)).toEqual([true, true, true]);
  });

  /** A dial is a name written there, and so is a node whose output could go there: a wire. */
  it("is none that takes a number, one of a list, yes or no, or a value a column holds, nor one only a wire brings", () => {
    const others = [pin({ kind: "number" }), pin({ kind: "choice", choices: [] }), pin({ kind: "flag" }), pin({ kind: "values", of: "table", column: "year", test: "equals" }), pin(undefined)];
    expect(others.map(holdsWords)).toEqual([false, false, false, false, false]);
  });

  it("is none whose way of being written is known only once the files are read: what it takes is not known yet", () => {
    expect(holdsWords(pin(() => ({ kind: "column", of: "table" })))).toBe(false);
  });
});
