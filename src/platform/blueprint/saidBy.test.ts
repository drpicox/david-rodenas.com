import { describe, expect, it } from "vitest";
import { saidBy } from "./saidBy";

describe("a value as the editor that sets it says it", () => {
  it("says words in a field of one line on one, a space where each line they were written on ended, as the field shows them", () => {
    expect(saidBy({ kind: "text" }, "Faint: not measured whole.\nThe line: the whole years.")).toBe("Faint: not measured whole. The line: the whole years.");
  });

  it("keeps the lines of words in a box of several lines, and in the box a table is pasted into, however many lines it is drawn with", () => {
    const table = "year, value\n2024, 3";
    expect([saidBy({ kind: "text", lines: 4 }, table), saidBy({ kind: "text", pasted: true }, table)]).toEqual([table, table]);
  });
});
