import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { changedOf } from "../platform/blueprint/run/changedOf";
import { evaluateBlueprint } from "../platform/blueprint/run/evaluateBlueprint";
import { examplesOf } from "../platform/blueprint/text/examplesOf";
import { parseBlueprint } from "../platform/blueprint/text/parseBlueprint";
import { withValue } from "../platform/blueprint/edits/withValue";
import { blueprintKitOf } from "../platform/plugin/blueprintKitOf";
import { allFeatures } from "./allFeatures";

const ROOT = new URL("../..", import.meta.url).pathname;
/** The files the site serves, but for the year still running, which is never committed: what is said here holds with it or without it. */
const read = (path: string) => {
  if (path.endsWith("/running.json")) throw new Error(`${path} is not kept`);
  return readFileSync(join(ROOT, "public", path), "utf8");
};
const kit = blueprintKitOf(allFeatures);
const page = readFileSync(join(ROOT, "content/projects/blueprints.md"), "utf8");
const examples = examplesOf(/^```::blueprint\n([\s\S]*?)^```/m.exec(page)?.[1] ?? "");

/** One of the page's blueprints run, a dial turned on it, and run again as the bench runs it, on what ran before: what ran again, and what changed. */
function turned(title: string, dial: string, value: string): { readonly ran: readonly string[]; readonly changed: readonly string[] } {
  const example = examples.find((each) => each.title === title);
  if (!example) throw new Error(`the page of blueprints writes none called ${title}`);
  const blueprint = parseBlueprint(example.text, kit).blueprint;
  const before = evaluateBlueprint(blueprint, kit, { read });
  const after = evaluateBlueprint(withValue(blueprint, dial, "value", value), kit, { read }, before);
  return { ran: [...after].filter(([id, result]) => result !== before.get(id)).map(([id]) => id), changed: [...changedOf(before, after)] };
}

describe("what turning a dial on the page's blueprints changes, which the board marks", () => {
  /**
   * The study of the blueprints counted the nodes that ran again; the board
   * marks those whose answer changed. On Patterns of heat and NO2 they are
   * not the same: the heat map of what is left of the NO2 runs again on
   * the months the weather is joined to, which are the same months at
   * Girona and at el Raval, and draws what it drew.
   */
  it("is, on Patterns of heat and NO2, every node after the weather station but the heat map of the NO2, which runs again and draws what it drew", () => {
    const { ran, changed } = turned("Patterns of heat and NO2", "town", "X4");
    expect(ran).toHaveLength(19);
    expect(ran.filter((id) => !changed.includes(id))).toEqual(["heatmap"]);
    expect(changed.filter((id) => !ran.includes(id)), "nothing that did not run").toEqual([]);
  });

  it("is, on Patterns of heat and NO2, the heat map too once the NO2 is measured somewhere else", () => {
    const { ran, changed } = turned("Patterns of heat and NO2", "point", "08015021");
    expect(changed).toEqual(ran);
    expect(changed).toContain("heatmap");
  });
});
