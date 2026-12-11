import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import type { Done } from "../../../platform/blueprint/Evaluation";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import type { NodeKind } from "../../../platform/blueprint/NodeKind";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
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
    expect(under(nights, "fit", { shown: [{ title: "Each decade", from: "per-ten" }] })).toBe("+20 nights a decade, shown as Each decade");
  });

  it("say the years a table holds only where a key says which year a row is: of stations, not the year each opened", () => {
    const stations = { columns: [{ name: "station", kind: "text" as const, key: true }, { name: "year", kind: "number" as const }], rows: [{ station: "WU", year: 1990 }, { station: "X4", year: 2010 }] };
    const { kind, done } = ran(["n = nights"], "n");
    expect(resultOf(kind, { ...done, outputs: { table: stations } })).toBe("2 stations");
    const commits = { columns: [{ name: "commit", kind: "number" as const, key: true }], rows: [{ commit: 1 }, { commit: 2 }] };
    expect(resultOf(kind, { ...done, outputs: { table: commits } }), "a key of numbers that are no years").toBe("2 commits");
  });

  /** A table pasted by a reader names its columns as the reader wrote them. */
  it("say the years a table holds however a reader wrote the name of the key that says them", () => {
    const pasted = { columns: [{ name: "Year", kind: "number" as const, key: true }, { name: "value", kind: "number" as const }], rows: [{ Year: 2024, value: 1 }, { Year: 2025, value: 2 }] };
    const { kind, done } = ran(["n = nights"], "n");
    expect(resultOf(kind, { ...done, outputs: { table: pasted } })).toBe("2 years, 2024 to 2025");
  });

  it("say a step that is not a picture by what shows it, not by its own title", () => {
    const nights = ["n = nights", "fit = trend table: n y: nights", 'readout "Each decade" value: fit.per-ten'];
    expect(under(nights, "fit", { title: "Trend", shown: [{ title: "Each decade", from: "per-ten" }] })).toBe("+20 nights a decade, shown as Each decade");
    expect(under(["n = nights"], "n", { title: "Nights" })).toBe("5 years, 2000 to 2004");
  });

  /** A title said after a figure is where a reader looks for that figure: the card that shows a sum's highest does not show its mean. */
  it("say each figure the board shows of a step with the picture that shows it: the one its words say with the pictures of that one, and every other by its name, as its picture shows it", () => {
    const summed = ["n = nights", "s = summary table: n column: nights", 'readout "The mean" value: s.mean', 'readout "The most" value: s.highest unit: nights', 'readout "The least" value: s.lowest'];
    const shown = [
      { title: "The mean", from: "mean" },
      { title: "The most", from: "highest", said: "18 nights" },
      { title: "The least", from: "lowest" },
    ];
    expect(under(summed, "s", { shown })).toBe("mean 14 nights of 5, shown as The mean; highest 18 nights, shown as The most; lowest 10, shown as The least");
    expect(under(summed, "s", { shown: shown.slice(1) })).toBe("mean 14 nights of 5; highest 18 nights, shown as The most; lowest 10, shown as The least");
  });

  it("say several pictures of the same figure together, after it", () => {
    const nights = ["n = nights", "fit = trend table: n y: nights"];
    expect(under(nights, "fit", { shown: [{ title: "Each decade", from: "per-ten" }, { title: "Ten years", from: "per-ten" }] })).toBe("+20 nights a decade, shown as Each decade and Ten years");
  });

  /** A program on the board paints its own picture and gives its figures besides, the first of which its card does not show. */
  it("say of a picture that gives figures besides what its picture says, with its title, and each figure shown by its name, as its picture shows it", () => {
    const rocket: NodeKind = { name: "rocket", title: "Rocket", role: "paint", shelf: "Programs", summary: "a trip", inputs: [], outputs: [{ name: "mass", label: "mass", type: "number" }, { name: "on-board", label: "years on board", type: "number" }], run: () => ({}) };
    const done: Done = { state: "done", inputs: {}, outputs: { mass: 25000, "on-board": 181.4 }, painting: { html: "<svg></svg>", caption: "to Tau Ceti: 181 years on board" }, settled: {}, said: "25000", key: [] };
    expect(resultOf(rocket, done, { title: "Rocket", shown: [{ title: "Years on board", from: "on-board", said: "181.4" }] })).toBe("to Tau Ceti: 181 years on board, shown as Rocket; years on board 181.4, shown as Years on board");
    expect(resultOf(rocket, done, { brief: true })).toBe("to Tau Ceti: 181 years on board");
  });

  it("say what a picture draws, and its title, by which a reader finds it beside the steps", () => {
    expect(under(["n = nights", 'b = bars "Nights a year" table: n'], "b", { title: "Nights a year" })).toBe("nights by year, 5 bars, shown as Nights a year");
  });

  it("say only what was kept, for a choice in a list, which is read beside the others", () => {
    expect(under(["n = nights", "k = keep table: n column: year is: at-least value: 2002"], "k", { brief: true })).toBe("keeps 3 of 5 years");
    expect(under(["n = nights"], "n", { brief: true })).toBe("5 years");
    const nights = ["n = nights", "fit = trend table: n y: nights"];
    expect(under(nights, "fit", { shown: [{ title: "Each decade", from: "per-ten" }], brief: true })).toBe("+20 nights a decade");
  });

  it("say nothing of a note, which gives nothing", () => {
    expect(under(['note text: "Start here"'], "note")).toBe("");
  });
});
