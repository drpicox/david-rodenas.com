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
/** The rows a filter kept, and of how many, as its foot says them: 57 of 57 rows; and whether it asks for a value yet. */
const keptOf = (said: string | undefined) => {
  const [, kept = "", of = "", asks = ""] = /^(\d+) of (\d+) rows( · choose a value)?$/.exec(said ?? "") ?? [];
  return { kept: Number(kept), of: Number(of), asks: asks !== "" };
};
const valuesOf = (open: OpenBlueprint, id: string) => open.now.nodes.find((node) => node.id === id)?.values;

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
    expect(open.notice).toBe("Before: whole equals yes. Now: year is at least 2007, keeping every row. Undo brings it back.");
    await settle();
    const all = keptOf(footOf(open, "whole"));
    const trend = footOf(open, "trend");
    expect([all.of > 0 && all.kept === all.of, everyNodeAnswers(open), trend?.endsWith(" °C a decade")]).toEqual([true, true, true]);
    const value = open.editorsOf(open.now.nodes.find((node) => node.id === "whole")!).get("value");
    const years = value?.kind === "choice" ? value.choices.map((choice) => Number(choice.value)) : [];
    expect(years.slice(0, 2)).toEqual([2007, 2008]);
    expect(years).toEqual(years.map((_, at) => 2007 + at));
    expect(value?.hint).toBe(`from 2007 to ${years.at(-1)}, the values of year here`);
    open.write("whole", "value", "2015", true);
    await settle();
    const some = keptOf(footOf(open, "whole"));
    expect([some.of === all.of && some.kept > 0 && some.kept < all.kept, everyNodeAnswers(open), footOf(open, "trend") !== trend]).toEqual([true, true, true]);
  });

  it("keeps every row of the filter a dial turns, given another column, setting the dial to the first month there is, which then slides along the months", async () => {
    const open = opened("One season, year by year");
    await settle();
    open.write("only", "column", "month", true);
    expect([valuesOf(open, "only"), valuesOf(open, "which")]).toEqual([{ column: "month", is: "at-least" }, { value: "1" }]);
    expect(open.notice).toBe("Before: season equals summer. Now: month is at least 1, keeping every row; Season set to 1. Undo brings it back.");
    await settle();
    const only = keptOf(footOf(open, "only"));
    expect([only.of > 0 && only.kept === only.of, everyNodeAnswers(open)]).toEqual([true, true]);
    expect(open.dials()[0]).toMatchObject({ label: "Season", editor: { kind: "number", min: 1, max: 12, step: 1 } });
    open.undo();
    expect([valuesOf(open, "only"), valuesOf(open, "which")]).toEqual([{ column: "season", is: "equals" }, { value: "summer" }]);
  });

  /**
   * Marta's and Jordi's way into the same task: they looked for a filter
   * among what could come next, after the filter of the months measured whole
   * and after A year a row, and were offered heat maps and correlations.
   */
  it("is offered first among what could come next, after the months measured whole and after A year a row, as some of the years kept: added, it keeps every year until one is chosen from the list of them", async () => {
    const open = opened("One season, year by year");
    await settle();
    expect([open.nextFor("whole")[0]?.label, open.nextFor("years")[0]?.label]).toEqual(["Keep some years…", "Keep some years…"]);
    const added = open.follow("years", open.nextFor("years")[0]!, { x: 0, y: 0 });
    await settle();
    const years = open.evaluation.get("years");
    const count = years?.state === "done" ? (years.outputs["table"] as { rows: unknown[] }).rows.length : 0;
    expect([keptOf(footOf(open, added)), everyNodeAnswers(open)]).toEqual([{ kept: count, of: count, asks: false }, true]);
    const value = open.editorsOf(open.now.nodes.find((node) => node.id === added)!).get("value");
    const listed = value?.kind === "choice" ? value.choices.map((choice) => Number(choice.value)) : [];
    expect([count > 10, listed[0], listed.length]).toEqual([true, 2007, count]);
  });

  /**
   * What was offered after the site's own months before a filter was, and
   * was pushed off the end of the row when the filters came first: the season
   * taken out, how the night goes with the rain.
   */
  it("is offered first after the site's own months, some of their years and seasons kept, and pushes nothing else that is offered off the row", async () => {
    const open = opened("One season, year by year");
    await settle();
    const labels = open.nextFor("months").map((offer) => offer.label);
    const keeping = labels.filter((label) => label.startsWith("Keep") || label.startsWith("Only"));
    expect([labels.slice(0, keeping.length), keeping.filter((label) => label.startsWith("Keep"))]).toEqual([keeping, ["Keep some years…", "Keep some seasons…"]]);
    expect(labels).toEqual(expect.arrayContaining(["Heat map of tn: month by year", "Trend of tn", "Mean of tn by year", "Mean of tn by month", "Take the season out", "Correlation of tn and rain", "Scatter: tn against rain"]));
  });

  it("keeps every row of a stretch given a test that asks for one value, until one is chosen, rather than none: five years of the lockdown's April, at least from 2017 to 2021", async () => {
    const open = opened("What the lockdown did to the evening");
    await settle();
    open.write("some", "is", "at-least", true);
    expect(valuesOf(open, "some")).toEqual({ column: "year", is: "at-least" });
    expect(open.notice).toBe("Before: year is between 2017 and 2021. Now: keeping every row until a value is chosen, as no row's year is at least 2017 2021. Undo brings it back.");
    await settle();
    const some = keptOf(footOf(open, "some"));
    expect([some.of > 0 && some.kept === some.of && some.asks, everyNodeAnswers(open)]).toEqual([true, true]);
  });
});
