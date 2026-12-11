// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import type { Example } from "../../../platform/blueprint/examplesOf";
import { BoardView } from "../../../platform/workbench/browser/BoardView";
import { NodeView } from "../../../platform/workbench/browser/NodeView";
import { OpenBlueprint } from "../../../platform/workbench/OpenBlueprint";
import { workbenchSaid } from "../../../platform/workbench/workbenchSaid";
import { schematicMarkup } from "../schematicMarkup";

/**
 * What the last edit changed is marked where it stands, until the next: on
 * the canvas each node (`NodeView`), at the display each module
 * (`schematicMarkup`), and on the board of either each picture, with what a
 * figure was under it (`BoardView`). The blueprint open says which
 * (`OpenBlueprint.report`), and each is handed it its own way: a node
 * whether it is one, the schematic the set, the board the report whole.
 * Nothing joins them to say they mark the same, and they changed together
 * to mark it: here one edit is drawn by all three, which must agree with
 * the report, and with each other.
 */
const MEAN: Example = {
  title: "Mean",
  slug: "mean",
  about: "",
  text: ['from = dial "From" value: 2000', "n = nights", "some = keep table: n column: year is: at-least value: from", "s = summary table: some column: nights", 'readout "The mean" value: s.mean', 'bars "Nights a year" table: some'].join("\n"),
};
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const nothing = () => {};

/** One edit made on the blueprint open, and how each place that marks it draws it. */
async function marked(edit: (open: OpenBlueprint) => void) {
  const open = new OpenBlueprint({ kit: aKit, files: { read: () => "", listen: () => nothing }, examples: [MEAN], own: { get: () => null, set: nothing }, linkTo: String, copy: async () => {} }, nothing, { positions: false });
  open.wake();
  await settle();
  edit(open);
  await settle();
  const { report, now: blueprint, evaluation } = open;
  const canvas = blueprint.nodes.flatMap((node) => {
    const view = new NodeView(aKit, node.id, { write: nothing, promote: nothing, rename: nothing, peek: nothing, takeOut: nothing }, workbenchSaid);
    view.show({ node, result: evaluation.get(node.id), wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected: false, changed: report?.changed.has(node.id) === true });
    return view.element.classList.contains("changed") ? [node.id] : [];
  });
  const schematic = document.createElement("div");
  schematic.innerHTML = schematicMarkup({ blueprint, kit: aKit, evaluation, changed: report?.changed });
  const board = new BoardView({ turn: nothing, find: nothing, trace: nothing, point: nothing, pointHow: nothing, rename: nothing, undo: nothing, redo: nothing });
  board.show(open.dials(), open.cards(), null, report);
  const cards = [...board.element.querySelectorAll<HTMLElement>(".bp-card.changed")].map((card) => card.dataset["key"]?.replace(/^card:/, "") ?? "");
  return {
    report: [...(report?.changed ?? [])].sort(),
    canvas: canvas.sort(),
    display: [...schematic.querySelectorAll<HTMLElement>(".lc-module.changed")].map((module) => module.dataset["node"] ?? "").sort(),
    pictures: cards.sort(),
    was: [...board.element.querySelectorAll(".bp-was")].map((was) => was.textContent),
  };
}

describe("what the last edit changed, marked alike on the canvas, at the display and on the board", () => {
  it("marks the nodes the report names, and no other, wherever they stand; and the pictures among them on the board, with what the figure was", async () => {
    const { report, canvas, display, pictures, was } = await marked((open) => open.write("from", "value", 2002, true));
    expect(report, "the nights before the dial gave what they gave").toEqual(["bars", "from", "readout", "s", "some"]);
    expect([canvas, display]).toEqual([report, report]);
    expect(pictures).toEqual(["bars", "readout"]);
    expect(was).toEqual(["was 14"]);
  });

  it("marks nothing anywhere once an edit changes no answer, or before the first", async () => {
    const moved = (open: OpenBlueprint) => open.edit({ ...open.now, nodes: open.now.nodes.map((node) => (node.id === "readout" ? { ...node, x: node.x + 40 } : node)) });
    for (const edit of [moved, nothing]) {
      const { report, canvas, display, pictures, was } = await marked(edit);
      expect([report, canvas, display, pictures, was]).toEqual([[], [], [], [], []]);
    }
  });
});
