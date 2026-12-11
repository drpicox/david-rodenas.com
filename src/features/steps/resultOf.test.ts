import { describe, expect, it } from "vitest";
import { aKit } from "../../platform/blueprint/aKit";
import type { Done } from "../../platform/blueprint/Evaluation";
import { evaluateBlueprint } from "../../platform/blueprint/evaluateBlueprint";
import type { NodeKind } from "../../platform/blueprint/NodeKind";
import { parseBlueprint } from "../../platform/blueprint/parseBlueprint";
import { resultOf } from "./resultOf";

/** A blueprint run with the made-up nights, which hand five years, 2000 to 2004; and what one of its nodes is and gave. */
function ran(lines: readonly string[], id: string): { readonly kind: NodeKind; readonly done: Done } {
  const { blueprint } = parseBlueprint(lines.join("\n"), aKit);
  const done = evaluateBlueprint(blueprint, aKit, { read: () => "" }).get(id);
  const kind = aKit.kinds.get(blueprint.nodes.find((node) => node.id === id)?.kind ?? "");
  if (done?.state !== "done" || !kind) throw new Error(`${id} gave nothing`);
  return { kind, done };
}
const under = (lines: readonly string[], id: string, facts?: Parameters<typeof resultOf>[2]) => {
  const { kind, done } = ran(lines, id);
  return resultOf(kind, done, facts);
};

describe("the words under a step: what it gave", () => {
  it("say a table in its own grain, the years it holds, and which they are", () => {
    expect(under(["n = nights"], "n")).toBe("5 years, 2000 to 2004");
  });

  it("say what a filter kept of what it was handed, and name what it left out, where a line can", () => {
    expect(under(["n = nights", "k = keep table: n column: year is: at-least value: 2002"], "k")).toBe("keeps 3 of 5 years, leaving out 2000 and 2001");
    expect(under(["n = nights", "k = keep table: n column: year is: at-least value: 2004"], "k")).toBe("keeps 1 of 5 years, in 2004");
  });

  it("say, of a filter that left out more than a line can name, which years it kept", () => {
    expect(under(["n = nights from: 1990", "k = keep table: n column: year is: at-least value: 1994"], "k")).toBe("keeps 1 of 5 years, in 1994");
    expect(under(["n = nights", "k = keep table: n column: nights is: at-most value: 10"], "k")).toBe("keeps 1 of 5 years, in 2000");
  });

  it("say that a step that kept every row it was handed kept them all, a filter that left out none, or a sort", () => {
    expect(under(["n = nights", "k = keep table: n column: year is: at-least value: 2000"], "k")).toBe("all 5 years, 2000 to 2004");
    expect(under(["n = nights", "s = sort table: n by: nights order: falling"], "s")).toBe("all 5 years, 2000 to 2004");
  });

  it("say what a step made anew in its own grain, a row a year", () => {
    expect(under(["n = nights", "g = group table: n by: year how: mean value: nights"], "g")).toBe("5 years, 2000 to 2004");
  });

  it("say none kept where a filter kept nothing", () => {
    expect(under(["n = nights", "k = keep table: n column: year is: at-least value: 2010"], "k")).toBe("keeps none of 5 years");
  });

  it("say a figure as the step says it, with its sign, and where the board shows it", () => {
    const nights = ["n = nights", "fit = trend table: n y: nights", 'readout "Each decade" value: fit.per-ten'];
    expect(under(nights, "fit")).toBe("+20 nights a decade");
    expect(under(nights, "fit", { shown: ["Each decade"] })).toBe("+20 nights a decade, shown as Each decade");
  });

  it("say the years a table holds only where a key says which year a row is: of stations, not the year each opened", () => {
    const stations = { columns: [{ name: "station", kind: "text" as const, key: true }, { name: "year", kind: "number" as const }], rows: [{ station: "WU", year: 1990 }, { station: "X4", year: 2010 }] };
    const { kind, done } = ran(["n = nights"], "n");
    expect(resultOf(kind, { ...done, outputs: { table: stations } })).toBe("2 stations");
  });

  it("say a step that is not a picture by what shows it, not by its own title", () => {
    const nights = ["n = nights", "fit = trend table: n y: nights", 'readout "Each decade" value: fit.per-ten'];
    expect(under(nights, "fit", { title: "Trend", shown: ["Each decade"] })).toBe("+20 nights a decade, shown as Each decade");
    expect(under(["n = nights"], "n", { title: "Nights" })).toBe("5 years, 2000 to 2004");
  });

  it("say what a picture draws, and its title, by which a reader finds it beside the steps", () => {
    expect(under(["n = nights", 'b = bars "Nights a year" table: n'], "b", { title: "Nights a year" })).toBe("nights by year, 5 bars, shown as Nights a year");
  });

  it("say only what was kept, for a choice in a list, which is read beside the others", () => {
    expect(under(["n = nights", "k = keep table: n column: year is: at-least value: 2002"], "k", { brief: true })).toBe("keeps 3 of 5 years");
    expect(under(["n = nights"], "n", { brief: true })).toBe("5 years");
    const nights = ["n = nights", "fit = trend table: n y: nights"];
    expect(under(nights, "fit", { shown: ["Each decade"], brief: true })).toBe("+20 nights a decade");
  });

  it("say nothing of a note, which gives nothing", () => {
    expect(under(['note text: "Start here"'], "note")).toBe("");
  });
});
