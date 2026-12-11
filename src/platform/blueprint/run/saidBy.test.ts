import { describe, expect, it } from "vitest";
import type { Literal } from "../NodeKind";
import { saidBy } from "./saidBy";

describe("a value as the editor that sets it says it", () => {
  it("says words in a field of one line on one, a space where each line they were written on ended, as the field shows them", () => {
    expect(saidBy({ kind: "text" }, "Faint: not measured whole.\nThe line: the whole years.")).toBe("Faint: not measured whole. The line: the whole years.");
  });

  it("keeps the lines of words in a box of several lines, and in the box a table is pasted into, however many lines it is drawn with", () => {
    const table = "year, value\n2024, 3";
    expect([saidBy({ kind: "text", lines: 4 }, table), saidBy({ kind: "text", pasted: true }, table)]).toEqual([table, table]);
  });

  /** A dial typed 1 while it turned nothing, then wired into a fitted line, drew the line while it said no. */
  it("says yes or no as a run hands it on: yes for yes, true, on and 1, written as words or not, and no for anything else", () => {
    const said = (value: Literal) => saidBy({ kind: "flag" }, value);
    expect([true, "yes", "true", "on", "1", 1].map(said)).toEqual(["yes", "yes", "yes", "yes", "yes", "yes"]);
    expect([false, "no", "0", 0, "maybe", "", 2].map(said)).toEqual(["no", "no", "no", "no", "no", "no", "no"]);
  });
});
