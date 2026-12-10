import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { examplesOf } from "../platform/blueprint/examplesOf";
import { blueprintKitOf } from "../platform/plugin/blueprintKitOf";
import { OpenBlueprint } from "../platform/workbench/OpenBlueprint";
import { allFeatures } from "./allFeatures";

const ROOT = new URL("../..", import.meta.url).pathname;
const read = (path: string) => readFileSync(join(ROOT, "public", path), "utf8");
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

/** One of the blueprints the page of blueprints writes, open at a bench as a reader opens it, and run on the files the site serves. */
function opened(title: string): OpenBlueprint {
  const page = readFileSync(join(ROOT, "content/projects/blueprints.md"), "utf8");
  const example = examplesOf(/^```::blueprint\n([\s\S]*?)^```/m.exec(page)?.[1] ?? "").find((each) => each.title === title);
  if (!example) throw new Error(`the page of blueprints writes none called ${title}`);
  const open = new OpenBlueprint({ kit: blueprintKitOf(allFeatures), files: { read, listen: () => () => {} }, examples: [example], own: { get: () => null, set: () => {} }, linkTo: () => "", copy: async () => {} }, () => {});
  open.wake();
  return open;
}

/** What a node of it says at its foot, and whether every node answered: a node that did not is drawn red, and the pictures after it blank. */
const footOf = (open: OpenBlueprint, id: string) => {
  const result = open.evaluation.get(id);
  return result?.state === "done" ? result.said : result?.state;
};
const everyNodeAnswers = (open: OpenBlueprint) => [...open.evaluation.values()].every((result) => result.state === "done");
/** The rows a filter kept, and of how many, as its foot says them: 57 of 57 rows. */
const keptOf = (said: string | undefined) => {
  const [, kept = "", of = ""] = /^(\d+) of (\d+) rows$/.exec(said ?? "") ?? [];
  return { kept: Number(kept), of: Number(of) };
};

/**
 * Pere's way through the fourth task of the study of the blueprints: in One
 * season, year by year, the filter of the months measured whole turned into
 * one of the years from 2000 on. Given the column year, it kept none of the
 * 57 months, the trend went red and the chart blank; and a year before the
 * first there is changed nothing, without a word. Said here of whatever years
 * the site holds, so that a year that ends, fetched in January, or the year
 * still running, which some copies hold, changes no claim.
 */
describe("a filter of the page of blueprints, worked on with the site's own data", () => {
  it("keeps every row when it is given another column, from the first year there is, and says what it asked before; a year chosen from the list of every year there is then keeps fewer, and moves the answer", async () => {
    const open = opened("One season, year by year");
    await settle();
    open.write("whole", "column", "year", true);
    expect(open.notice).toBe("Only the months measured whole now keeps every row: year is at least 2007. It was whole equals yes; Undo brings it back.");
    await settle();
    const all = keptOf(footOf(open, "whole"));
    const trend = footOf(open, "trend");
    expect([all.of > 0 && all.kept === all.of, everyNodeAnswers(open), trend?.endsWith(" °C a decade")]).toEqual([true, true, true]);
    const value = open.editorsOf(open.now.nodes.find((node) => node.id === "whole")!).get("value");
    const years = value?.kind === "choice" ? value.choices.map((choice) => Number(choice.value)) : [];
    expect(years.slice(0, 2)).toEqual([2007, 2008]);
    expect(years).toEqual(years.map((_, at) => 2007 + at));
    expect(value?.hint).toBe(`the years here run from 2007 to ${years.at(-1)}`);
    open.write("whole", "value", "2015", true);
    await settle();
    const some = keptOf(footOf(open, "whole"));
    expect([some.of === all.of && some.kept > 0 && some.kept < all.kept, everyNodeAnswers(open), footOf(open, "trend") !== trend]).toEqual([true, true, true]);
  });
});
