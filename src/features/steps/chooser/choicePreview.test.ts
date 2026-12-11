import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import type { NodeKind } from "../../../platform/blueprint/NodeKind";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import type { Table } from "../../../platform/blueprint/Table";
import { choicePreview } from "./choicePreview";

/** The made-up nights' five years, 2000 to 2004, as a step after them is handed them. */
function nights(): Table {
  const { blueprint } = parseBlueprint("n = nights", aKit);
  const done = evaluateBlueprint(blueprint, aKit, { read: () => "" }).get("n");
  if (done?.state !== "done") throw new Error("the nights gave nothing");
  return done.outputs["table"] as Table;
}
const kind = (name: string): NodeKind => {
  const found = aKit.kinds.get(name);
  if (!found) throw new Error(`no ${name}`);
  return found;
};

describe("what a step would give for each choice of a list, said before it is chosen", () => {
  it("is what the step keeps of what it was handed, for each year a filter could keep from", () => {
    const said = choicePreview(kind("keep"), { table: nights(), column: "year", is: "at-least" }, "value", [2000, 2002, 2004]);
    expect([...said]).toEqual([
      [2000, "all 5 years"],
      [2002, "keeps 3 of 5 years"],
      [2004, "keeps 1 of 5 years"],
    ]);
  });

  it("is said of a choice as the step takes it written by hand: a year chosen from the column is the year written", () => {
    const said = choicePreview(kind("keep"), { table: nights(), column: "year" }, "value", [2002]);
    expect(said.get(2002)).toBe("keeps 1 of 5 years");
  });

  it("hands the step a choice as the input it is for takes it written by hand: a 3 chosen for a number is three", () => {
    const told: NodeKind = { ...kind("sort"), name: "told", inputs: [{ name: "what", label: "what", type: "text" }, { name: "count", label: "count", type: "number" }], outputs: [], run: (inputs) => ({ said: `${typeof inputs["count"]} ${typeof inputs["what"]}` }) };
    expect(choicePreview(told, { what: "rows" }, "count", ["3"]).get("3")).toBe("number string");
  });

  it("is what a figure would be for each column it could be worked out of", () => {
    const said = choicePreview(kind("trend"), { table: nights(), x: "year" }, "y", ["nights", "year"]);
    expect(said.get("nights")).toBe("+20 nights a decade");
  });

  it("is nothing for a choice the step cannot run on, which the list then says nothing of", () => {
    const said = choicePreview(kind("keep"), { table: nights(), is: "at-least" }, "column", ["year", "nowhere"]);
    expect([...said.keys()]).toEqual(["year"]);
  });

  /** A list of choices is drawn as the reader opens it: a file fetched for each would keep them waiting, and fetch what they may never choose. */
  it("never fetches a file: a step that would read one to say what a choice gives says nothing of it", () => {
    const asked: string[] = [];
    const fetching: NodeKind = { ...kind("nights"), name: "fetching", run: (_, context) => ({ said: context.read(`/data/${asked.push("read")}.json`) }) };
    const said = choicePreview(fetching, {}, "from", [2000, 2001]);
    expect(said.size).toBe(0);
    expect(asked).toEqual(["read", "read"]);
  });

  it("stops when its time is up, saying the choices it reached and none after, rather than keeping a reader waiting", () => {
    let now = 0;
    const clock = () => (now += 10);
    const said = choicePreview(kind("keep"), { table: nights(), column: "year", is: "at-least" }, "value", [2000, 2001, 2002, 2003, 2004], 25, clock);
    expect([...said.keys()]).toEqual([2000, 2001]);
  });
});
