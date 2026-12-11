import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { examplesOf } from "../platform/blueprint/examplesOf";
import { blueprintKitOf } from "../platform/plugin/blueprintKitOf";
import { OpenBlueprint } from "../platform/workbench/OpenBlueprint";
import { workbenchSaid } from "../platform/workbench/workbenchSaid";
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

  it("names a filter put in after a step by what it follows, a value written on it as its row writes it, and the filter taken out: in One season, year by year", async () => {
    const open = opened("One season, year by year");
    await settle();
    const put = open.putAfter("years", "keep");
    if (!put) throw new Error("no filter put in after A year a row");
    expect(open.undoing).toBe("Keep rows put after A year a row");
    await settle();
    open.write(put.added, "value", 2015, true);
    expect(open.undoing).toBe("Keep rows: value 2015");
    open.takeOut([put.added]);
    expect(open.undoing).toBe("Keep rows taken out");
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
