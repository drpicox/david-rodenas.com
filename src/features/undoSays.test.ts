import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { examplesOf } from "../platform/blueprint/text/examplesOf";
import { blueprintKitOf } from "../platform/plugin/blueprintKitOf";
import { OpenBlueprint } from "../platform/workbench/OpenBlueprint";
import { workbenchSaid } from "../platform/workbench/said/workbenchSaid";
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

/**
 * What the study of the blueprints found of getting back: Undo took back
 * something no reader could name, once nothing seen at all, and a first
 * example changed on another day looked like the page's own. Asked here of
 * the page's own blueprints, with the site's own data, as a reader works on
 * them.
 */
describe("Undo, on the page's blueprints, names what it would take back, as the reader did it", () => {
  it("names the station turned on the board by its name, and the kind of day by its own words: Jordi's changes to Nights that do not cool, each taken back by name, and Reset", async () => {
    const open = opened("Nights that do not cool");
    await settle();
    open.write("station", "value", "D5", true);
    expect([open.undoing, open.whose.said]).toEqual(["Station set to Barcelona - Observatori Fabra", workbenchSaid.whose.yours.said]);
    open.write("kind", "value", "tropical-nights", true);
    expect(open.undoing).toBe("Kind of day set to tropical nights");
    open.undo();
    expect([open.notice, open.undoing, open.redoing]).toEqual(["Undone: Kind of day set to tropical nights. Redo does it again.", "Station set to Barcelona - Observatori Fabra", "Kind of day set to tropical nights"]);
    open.reset();
    expect([open.undoing, open.whose.said]).toEqual(["Reset", workbenchSaid.whose.page.said]);
  });

  it("names a value put on the board by ◉ by the input and the node it is on, since the dial is called only as the input is: of of Trend", async () => {
    const open = opened("Nights that do not cool");
    await settle();
    open.promote("trend", "y", { x: 0, y: 0 });
    expect(open.undoing).toBe("of of Trend put on the board");
  });

  /** What the review of the blueprints' words found: Undo: Keep rows: value 2015, where the step itself read Keep the rows where year equals 2015. */
  it("names a filter put in after a step by what it follows, a value written on it by the step's own sentence, as it now reads, and the filter taken out: in One season, year by year", async () => {
    const open = opened("One season, year by year");
    await settle();
    const put = open.putAfter("years", "keep");
    if (!put) throw new Error("no filter put in after A year a row");
    expect(open.undoing).toBe("Keep rows put after A year a row");
    await settle();
    open.write(put.added, "value", 2015, true);
    expect([open.undoing, open.report?.done], "Undo, and the line, before the run").toEqual(["Keep the rows where year equals 2015", "Keep the rows where year equals 2015."]);
    open.write(put.added, "is", "at-least", true);
    expect(open.undoing, "its test chosen").toBe("Keep the rows where year is at least 2015");
    open.write(put.added, "is", "has-a-value", true);
    expect(open.undoing, "a test that asks for no value, which leaves the one written unread").toBe("Keep the rows where year has a value");
    open.undo();
    expect([open.redoing, open.notice]).toEqual(["Keep the rows where year has a value", "Undone: Keep the rows where year has a value. Redo does it again."]);
    open.takeOut([put.added]);
    expect(open.undoing).toBe("Keep rows taken out");
  });

  /**
   * What the review of Undo's sentences found: a filter given another column
   * sets the dial that hands it its value in the same edit, and its sentence
   * said the value the dial handed before, Season set to 2006; Only one
   * season: keep the rows where year is at least summer.
   */
  it("names a filter given another column by the value its dial is set to in the same edit, as the run will hand it, on every blueprint of the page where a dial hands a filter its value", async () => {
    const said = async (title: string, node: string, pin: string, value: string) => {
      const open = opened(title);
      await settle();
      open.write(node, pin, value, true);
      return [open.undoing, open.report?.done];
    };
    expect(await said("One season, year by year", "only", "column", "year")).toEqual([
      "Season set to 2006; Only one season: keep the rows where year is at least 2006",
      "Season set to 2006; Only one season: keep the rows where year is at least 2006.",
    ]);
    expect((await said("Barcelona since 1780", "kept", "column", "mean"))[0]).toBe("From set to 12.51; From the dial's year on: keep the rows where mean is at least 12.51");
    expect((await said("Does the NO2 rise as the evening cools?", "early", "column", "year"))[0]).toBe("The afternoon, hours set to 2011; The afternoon's hours: keep the rows where year is at least 2011");
    expect((await said("What the lockdown did to the evening", "month", "column", "year"))[0]).toBe("Month set to 2011; One month: keep the rows where year is at least 2011");
    expect((await said("Does the NO2 rise as the evening cools?", "early", "is", "equals"))[0], "a test changed, the stretch its dial hands said as the test now reads it, as it is written").toBe("The afternoon's hours: keep the rows where hour equals 13 16");
  });

  /** What the review of Undo's sentences found: Keep the rows where year is between 2015, of a stretch with one end written, which the step shows from 2015 to 2025 and keeps so. */
  it("names a stretch with one end written by the two ends the step shows, the end not written at the last of the column's values, which keeps the same rows", async () => {
    const open = opened("One season, year by year");
    await settle();
    const put = open.putAfter("years", "keep");
    if (!put) throw new Error("no filter put in after A year a row");
    await settle();
    open.write(put.added, "value", 2015, true);
    await settle();
    open.write(put.added, "is", "between", true);
    expect([open.undoing, open.report?.done]).toEqual(["Keep the rows where year is between 2015 and 2025", "Keep the rows where year is between 2015 and 2025."]);
  });

  /** What breaking Undo's sentences found no test noticing: the steps a wire brings a step its tables from said by the names the text gives them, heat and air, which the canvas shows nowhere. */
  it("names the steps a value written on a step reads its tables from by their titles, as the canvas does, not by the names the text gives them", async () => {
    const open = opened("Does the heat bring the NO2?");
    await settle();
    open.write("both", "on", "month", true);
    expect(open.undoing).toBe("Set the rows of Weather by month beside those of NO2 by month that agree with them on month");
  });

  it("names a value written on a step with a title of its own, or on a later part of its sentence, by its title and the part of its sentence that holds it", async () => {
    const open = opened("Nights that do not cool");
    await settle();
    open.write("whole", "value", "no", true);
    expect(open.undoing, "the filter, Only the whole years").toBe("Only the whole years: keep the rows where whole equals no");
    open.write("bars", "caption", "Made up", true);
    expect(open.undoing, "the bars, Days a year").toBe("Days a year: captioned Made up");
  });

  /** The review of the notes found Undo: Note: text Turn the station, where text, the name no row shows, read as one of the reader's own words. */
  it("names the words written in a note, and the table pasted into Your numbers, by their node alone, since they are all it takes and their row has no name", async () => {
    const open = opened("Nights that do not cool");
    await settle();
    const note = open.add("note", { x: 0, y: 0 });
    open.write(note, "text", "Turn the station: the bars move.", true);
    expect(open.undoing).toBe("Note: Turn the station: the bars move.");
    open.write(note, "text", "Turn the station.\nThe bars move.", true);
    expect(open.undoing).toBe("Note: 2 lines");
    open.write(note, "text", "", true);
    expect(open.undoing).toBe("Note: cleared");
    const own = opened("Your own");
    await settle();
    own.write("mine", "text", "year, value\n2024, 3\n2025, 5", true);
    expect(own.undoing).toBe("Your numbers: 3 lines");
  });
});
