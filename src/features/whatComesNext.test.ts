import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Blueprint, PinRef } from "../platform/blueprint/Blueprint";
import { evaluateBlueprint } from "../platform/blueprint/run/evaluateBlueprint";
import { examplesOf } from "../platform/blueprint/text/examplesOf";
import { blueprintKitOf } from "../platform/plugin/blueprintKitOf";
import { cardsOf } from "../platform/workbench/cardsOf";
import { OpenBlueprint, type Put } from "../platform/workbench/OpenBlueprint";
import { allFeatures } from "./allFeatures";

const ROOT = new URL("../..", import.meta.url).pathname;
const read = (path: string) => readFileSync(join(ROOT, "public", path), "utf8");
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const kit = blueprintKitOf(allFeatures);
const page = readFileSync(join(ROOT, "content/projects/blueprints.md"), "utf8");
const examples = examplesOf(/^```::blueprint\n([\s\S]*?)^```/m.exec(page)?.[1] ?? "");

/** One of the page's blueprints, open at a bench as a reader opens it, run on the files the site serves. */
async function opened(title: string): Promise<OpenBlueprint> {
  const example = examples.find((each) => each.title === title);
  if (!example) throw new Error(`the page of blueprints writes none called ${title}`);
  const open = new OpenBlueprint({ kit, files: { read, listen: () => () => {} }, examples: [example], own: { get: () => null, set: () => {} }, linkTo: () => "", copy: async () => {} }, () => {});
  open.wake();
  await settle();
  return open;
}

/** What the board shows of each picture and figure: what it paints, or why it cannot, in the order the board has them. */
const board = (blueprint: Blueprint, evaluation: OpenBlueprint["evaluation"]) =>
  cardsOf(blueprint, kit, evaluation).map((card) => `${card.title}: ${card.painting ? JSON.stringify(card.painting) : (card.problem ?? (card.held ? `held back by ${card.held.title}` : card.waiting ? "waiting" : "nothing"))}`);

/**
 * Something put in after a node of one of the page's blueprints, as a reader
 * puts it: what reads it, the output it was put after, and what the board
 * shows then, run as the bench runs it, on what ran before; then taken back
 * by one Undo, which has to give back the blueprint as it was.
 */
function tried(open: OpenBlueprint, put: () => Put | null): { readonly readers: readonly string[]; readonly after?: PinRef; readonly board: readonly string[] } | null {
  const before = open.now;
  const done = put();
  if (!done) return null;
  const after = open.now.wires.find((wire) => wire.to.node === done.added)?.from;
  const shown = board(open.now, evaluateBlueprint(open.now, kit, { read }, open.evaluation));
  open.undo();
  expect(open.now, "one Undo gives back the blueprint as it was").toBe(before);
  return { readers: done.readers, ...(after && { after }), board: shown };
}

/**
 * The time a test is given that puts in a step after every node of all
 * twenty of the page's blueprints, every step it offers there or every kind
 * of step there is, some hundreds and some thousands, each run as the bench
 * runs it, the source of this site grouped and laid out again among them:
 * three seconds alone, and up to seventeen when three checks run at once, as
 * they do when agents commit together. What it holds is that no step put in
 * anywhere moves an answer, so none can be left out; the cost is the kit's
 * own running, which the test only asks for.
 */
const EVERYWHERE = 60_000;

/** Whether an output of a blueprint is read by anything: a step put in after it has something to go before. */
const isRead = (blueprint: Blueprint, output: PinRef | undefined) => blueprint.wires.some((wire) => wire.from.node === output?.node && wire.from.pin === output?.pin);

/**
 * What the review of the step that goes into the chain found, offer by offer,
 * on the page's own blueprints: the ten with the most NO2 put in after NO2
 * by month left a correlation with no row to go through, and moved three
 * others; the ten with the most nights made the trend of One season one of
 * ten scattered years; the files gathered into boxes left the picture of the
 * files asking for a file. A step put in moves no answer, nor stops one, until
 * the reader chooses a value on it; and a filter, which keeps every row until
 * then, goes into the chain wherever what it follows is read further on.
 */
describe("what comes next, put in after any node of any of the page's blueprints", () => {
  it("changes nothing the board shows, offer by offer, until a value is chosen on it; a filter of some of the rows, or of the files, goes into the chain wherever what it follows is read further on; and one Undo takes each back", async () => {
    for (const example of examples) {
      const open = await opened(example.title);
      const shown = board(open.now, open.evaluation);
      for (const node of open.now.nodes)
        for (const offer of open.nextFor(node.id)) {
          const put = tried(open, () => open.follow(node.id, offer));
          const what = `${example.title}: ${offer.label}, after ${node.title ?? node.id}`;
          expect(put?.board.slice(0, shown.length), what).toEqual(shown);
          if (/^Keep (some|files)/.test(offer.label) && isRead(open.now, put?.after)) expect(put?.readers.length, `${what}, into the chain`).toBeGreaterThan(0);
        }
      open.stop();
    }
  }, EVERYWHERE);

  it("changes nothing the board shows where a step of any kind is put in after a node by ＋ Node, with that node chosen; a filter, which keeps every row until a value is chosen on it, goes into the chain after a table, or a graph, wherever that is read further on", async () => {
    const steps = [...kit.kinds.values()].filter((kind) => kind.role === "step" && kind.flag === undefined);
    for (const example of examples) {
      const open = await opened(example.title);
      const shown = board(open.now, open.evaluation);
      for (const node of open.now.nodes)
        for (const kind of steps) {
          const put = tried(open, () => open.putAfter(node.id, kind.name));
          const what = `${example.title}: ${kind.title}, after ${node.title ?? node.id}`;
          expect(put?.board.slice(0, shown.length) ?? shown, what).toEqual(shown);
          const answered = open.evaluation.get(node.id)?.state === "done";
          const takes = kit.kinds.get(node.kind)?.outputs.find((pin) => pin.name === put?.after?.pin)?.type === kind.inputs[0]?.type;
          if (put && answered && takes && (kind.name === "keep" || kind.name === "keep-files") && isRead(open.now, put.after)) expect(put.readers.length, `${what}, into the chain`).toBeGreaterThan(0);
        }
      open.stop();
    }
  }, EVERYWHERE);
});
