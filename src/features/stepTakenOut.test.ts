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

/** What feeds each input of a node, by the node it comes from. */
const readFrom = (open: OpenBlueprint, id: string) => open.now.wires.filter((wire) => wire.to.node === id).map(({ from, to }) => `${to.pin} ← ${from.node}`);
/** What each picture of the board shows, by its title: what it painted, or why it could not. */
const boardOf = (open: OpenBlueprint) => open.cards().map((card) => [card.title, card.painting?.html ?? card.problem ?? "nothing"]);

/**
 * What the review of Delete found on the blueprints of the page that read
 * the site's own source: a step handed the graph of the source, which it
 * reads as the table of its files, and giving a table, taken out, left the
 * table after it with nothing to read, where the same step handed a table
 * joins the chain again.
 */
describe("a step of the page's blueprints of the site's source taken out, as Delete takes it out, worked on with the site's own data", () => {
  it("leaves what read a sort of the files changed often reading the graph of them, as the table of its files: in Files that keep changing, the files are listed still, no longer the most changed first", async () => {
    const open = opened("Files that keep changing");
    await settle();
    expect(open.takeOut(["ranked"])).toEqual([{ from: "kept", readers: ["show-table"] }]);
    await settle();
    expect([readFrom(open, "show-table"), open.evaluation.get("show-table")?.state]).toEqual([["table ← kept"], "done"]);
  });

  it("leaves what read the ten most needed files reading the graph of them all: in The files everything needs, the table lists files still", async () => {
    const open = opened("The files everything needs");
    await settle();
    expect(open.takeOut(["ten"])).toEqual([{ from: "ranked", readers: ["show-table"] }]);
    await settle();
    expect([readFrom(open, "show-table"), open.evaluation.get("show-table")?.state]).toEqual([["table ← ranked"], "done"]);
  });

  it("leaves what read the table of the source's files reading the source, every answer as it was, since the graph is that table wherever one is taken: in How much the files are needed", async () => {
    const open = opened("How much the files are needed");
    await settle();
    const before = boardOf(open);
    expect(before.map(([title]) => title)).toEqual(["Files, by how many need them", "Half the files are needed by at most", "The most needed is needed by"]);
    expect(open.takeOut(["files"])).toEqual([{ from: "source", readers: ["spread", "summed"] }]);
    await settle();
    expect(boardOf(open)).toEqual(before);
  });
});
