import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import type { Evaluation, NodeResult } from "../../../platform/blueprint/Evaluation";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { sentenceText } from "../../../platform/blueprint/sentences/sentenceText";
import { stepSaidOf } from "./stepSaidOf";
import { stepsOf } from "../stepsOf";

/** A blueprint run with the made-up nights, which hand five years, 2000 to 2004, and one of its steps said as a list says it. */
function said(lines: readonly string[], id: string, run: (results: Evaluation) => Evaluation = (results) => results, pictures = new Map<string, { title: string; said?: string }>()) {
  const { blueprint } = parseBlueprint(lines.join("\n"), aKit);
  const results = run(evaluateBlueprint(blueprint, aKit, { read: () => "" }));
  const step = stepsOf(blueprint, aKit).find((each) => each.node === id) ?? { node: id, shown: [] };
  const { parts, ...rest } = stepSaidOf(step, blueprint, aKit, results, () => "", pictures);
  return { sentence: sentenceText(parts), ...rest };
}

describe("one step of a list, said", () => {
  it("is its kind's sentence, filled with what it holds, and under it what it gave, as a line says it", () => {
    expect(said(["n = nights", "k = keep table: n column: year is: at-least value: 2002"], "k")).toEqual({
      sentence: "Keep the rows where year is at least 2002",
      gave: "Keeps 3 of 5 years, leaving out 2000 and 2001.",
      trouble: false,
    });
  });

  it("says the step a table or a line comes from by the name the rest of the list calls it by: its title, or a trend with none by the figure of the board it works out", () => {
    const lines = ["n = nights", 'lines "The nights" table: n line: fit.line', "fit = trend table: n y: nights", 'readout "Each decade" value: fit.per-ten'];
    expect(said(lines, "lines").sentence).toBe("Draw a line of nights along year, with the fitted line from Each decade");
    expect(said([...lines.slice(0, 2), 'fit = trend "Decade slope" table: n y: nights', lines[3] ?? ""], "lines").sentence).toContain("with the fitted line from Decade slope");
  });

  it("says a figure it works out with the number of the board that shows it, as that number says it, and draws a trend's dots with its line", () => {
    const lines = ["n = nights", "fit = trend table: n y: nights", 'decade = readout "Each decade" value: fit.per-ten'];
    const { gave, trouble, picture } = said(lines, "fit", undefined, new Map([["decade", { title: "Each decade", said: "+20 nights" }]]));
    expect([gave, trouble]).toEqual(["+20 nights a decade, shown as Each decade.", false]);
    expect(picture).toMatch(/^<svg[\s\S]*<\/svg>$/);
    expect(said(lines, "n").picture, "a picture only of a trend").toBeUndefined();
  });

  it("keeps a trend's last picture while it cannot answer anew, as the board keeps its last answer, faint; and, before it has ever answered, the room its picture will take, until it is found it cannot", () => {
    const lines = ["n = nights", "fit = trend table: n y: nights"];
    const { picture } = said(lines, "fit");
    const waiting = said(lines, "fit", (results) => {
      const was = results.get("fit");
      return new Map<string, NodeResult>([...results, ["n", { state: "waiting", path: "/data/x.json" }], ["fit", { state: "blocked", by: "n", fetching: "/data/x.json", ...(was?.state === "done" && { was }) }]]);
    });
    expect(waiting).toMatchObject({ gave: "Waits for Nights.", picture, stale: true });
    expect(said(lines, "fit", () => new Map()), "before it has run").toMatchObject({ gave: "", picture: "" });
    const first = (fit: NodeResult) => said(lines, "fit", () => new Map<string, NodeResult>([["n", { state: "waiting", path: "/data/x.json" }], ["fit", fit]])).picture;
    expect([first({ state: "waiting", path: "/data/x.json" }), first({ state: "blocked", by: "n", fetching: "/data/x.json" })], "its first file on its way").toEqual(["", ""]);
    expect(said(lines, "fit", (results) => new Map<string, NodeResult>([...results, ["fit", { state: "blocked", by: "n" }]])).picture, "held back by a step that cannot answer: nothing to keep, nor to wait for").toBeUndefined();
    expect(first({ state: "failed", message: "no rows", inputs: {}, key: [] }), "failed").toBeUndefined();
    expect(said(lines, "fit").stale, "its own picture").toBeUndefined();
  });

  it("leaves out what a step is not asked for: the value of a filter whose test asks for none, though one is written", () => {
    const sentence = (is: string) => said(["n = nights", `k = keep table: n column: year is: ${is} value: 2002`], "k").sentence;
    expect([sentence("has-a-value"), sentence("is-empty"), sentence("equals")]).toEqual(["Keep the rows where year has a value", "Keep the rows where year is empty", "Keep the rows where year equals 2002"]);
    const { blueprint } = parseBlueprint("n = nights\nk = keep table: n column: year is: has-a-value", aKit);
    const results = evaluateBlueprint(blueprint, aKit, { read: () => "" });
    const { parts } = stepSaidOf({ node: "k", shown: [] }, blueprint, aKit, results, () => "", new Map());
    expect(parts.some((part) => "run" in part), "no part in brackets left to offer the value in").toBe(false);
  });

  it("says why it gave nothing, as its foot says it: what to choose, a step that holds it back by the name a reader sees it by, a file on its way", () => {
    expect(said(["k = keep column: year is: at-least value: 2002"], "k")).toMatchObject({ gave: "Choose where it reads its table from.", trouble: true });
    const held = said(['n = nights "Hot ones"', "k = keep table: n column: year is: at-least value: 2002"], "k", (results) => new Map<string, NodeResult>([...results, ["k", { state: "blocked", by: "n" }]]));
    expect(held).toMatchObject({ gave: "Held back by Hot ones.", trouble: false });
    const lines = ["n = nights", 'lines "The nights" table: n line: fit.line', "fit = trend table: n y: nights", 'readout "Each decade" value: fit.per-ten'];
    expect(said(lines, "lines", (results) => new Map<string, NodeResult>([...results, ["lines", { state: "blocked", by: "fit" }]])).gave, "a trend by the figure it works out, as the rest of the list calls it").toBe("Held back by Each decade.");
    expect(said(["n = nights"], "n", () => new Map<string, NodeResult>([["n", { state: "waiting", path: "/data/x.json" }]]))).toMatchObject({ gave: "Fetching its data…", trouble: false });
  });

  it("says a step of a kind there is none of by what it is written as, and that there is none", () => {
    expect(said(["n = nowhere"], "n")).toEqual({ sentence: "nowhere", gave: "There is no kind of node called nowhere.", trouble: true });
  });
});
