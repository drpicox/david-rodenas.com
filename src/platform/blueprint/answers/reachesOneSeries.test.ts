import { describe, expect, it } from "vitest";
import { aKit } from "../aKit";
import { parseBlueprint } from "../text/parseBlueprint";
import { reachesOneSeries } from "./reachesOneSeries";

const reaches = (lines: readonly string[], from: string) => reachesOneSeries(parseBlueprint(lines.join("\n"), aKit).blueprint, aKit, [from]);

describe("whether what a node gives is drawn, however far along its wires, as one series", () => {
  it("is so where a wire brings it, through any step, to bars, or to lines not split", () => {
    expect(reaches(["n = nights", "k = keep table: n", 'bars "Nights" table: k'], "n")).toBe(true);
    expect(reaches(["n = nights", "k = keep table: n", "s = sort table: k", 'lines "Nights" table: s'], "n")).toBe(true);
    expect(reaches(['bars "Nights" table: n', "n = nights"], "n"), "a picture written before what it draws").toBe(true);
  });

  it("is not where the lines are split, by hand or by a wire, nor where only a scatter or a number shows it, nor what comes after it", () => {
    expect(reaches(["n = nights", 'lines "Nights" table: n split: year'], "n")).toBe(false);
    // A column is named by its words: a wire into it names what it comes out of, after a dot.
    expect(reaches(["by = dial value: year", "n = nights", 'lines "Nights" table: n split: by.value'], "n")).toBe(false);
    expect(reaches(["n = nights", "scatter table: n", "t = trend table: n", "readout value: t.per-ten"], "n")).toBe(false);
    expect(reaches(["n = nights", "k = keep table: n", 'bars "Nights" table: n'], "k"), "a step beside the picture, not before it").toBe(false);
  });

  it("is so of the picture itself, where a dial turns one of its own inputs", () => {
    expect(reaches(["n = nights", 'b = bars "Nights" table: n'], "b")).toBe(true);
  });
});
