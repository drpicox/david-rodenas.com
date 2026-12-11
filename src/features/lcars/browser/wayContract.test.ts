// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { Workbench } from "../../../platform/workbench/browser/Workbench";
import { workbenchSaid } from "../../../platform/workbench/said/workbenchSaid";
import { schematicMarkup } from "../schematicMarkup";

/**
 * How is this worked out?, asked under a picture of the board, lights the
 * way the picture is made, at either bench: the canvas lights it itself, the
 * display as its schematic draws it (`schematicMarkup`), and the button is
 * worded on both by the phrasebook (`workbenchSaid`), which the board of
 * either speaks in. Nothing joins them to say that they light the same way,
 * what the picture stands on and the wires into it, and nothing beside it,
 * and they changed together to light it, as they had to ring what changes
 * no answer. Here the canvas is asked, by the name the phrasebook gives the
 * button, as a reader who hears it presses it, and the way it lit is handed
 * to the schematic, which has to light the same.
 */
const TEXT = ['place = dial "Station" value: X4', "n = nights place: place", 'bars "Nights a year" table: n', "t = trend table: n y: nights", 'readout "Each decade" value: t.per-ten', "lone = nights"].join("\n");
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const made: Workbench[] = [];
/** A wire, by the input it goes into and the output it comes from, as the schematic calls a conduit. */
const called = (wire: { readonly from: { readonly node: string; readonly pin: string }; readonly to: { readonly node: string; readonly pin: string } }) => `${wire.to.node}.${wire.to.pin}:${wire.from.node}.${wire.from.pin}`;

/** The way the canvas lit, once the button under a picture was pressed by its name: the nodes, those that stand back, and the wires. */
async function litOnTheCanvas(picture: string) {
  const bench = new Workbench({ kit: aKit, files: new FilesInBrowser(async () => ""), examples: [{ title: "Way", slug: "way", about: "", text: TEXT }], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
  made.push(bench);
  document.body.replaceChildren(bench.element);
  bench.wake();
  await settle();
  const button = [...bench.element.querySelectorAll<HTMLButtonElement>(".wb-board button")].find((each) => each.getAttribute("aria-label") === workbenchSaid.board.howOf(picture));
  if (!button) throw new Error(`no button under ${picture} called ${workbenchSaid.board.howOf(picture)}`);
  expect(button.textContent).toBe(workbenchSaid.board.how);
  button.click();
  const ids = (selector: string) => [...bench.element.querySelectorAll<HTMLElement>(selector)].map((node) => node.dataset["node"] ?? "").sort();
  const { blueprint } = parseBlueprint(TEXT, aKit);
  // A wire's path stands before the wider one a hand takes it by, which says what it goes into.
  const wires = [...bench.element.querySelectorAll<SVGElement>(".wb-wire-hit")].flatMap((hit) => {
    const [node = "", pin = ""] = (hit.dataset["to"] ?? "").split("\u0000");
    const wire = blueprint.wires.find((each) => each.to.node === node && each.to.pin === pin);
    return wire && hit.previousElementSibling?.classList.contains("lineage") ? [called(wire)] : [];
  });
  return { blueprint, chosen: ids(".wb-node.selected"), lit: ids(".wb-node.lineage"), aside: ids(".wb-node:not(.lineage)"), wires: wires.sort() };
}

/** The same way drawn by the schematic, with the module chosen that the canvas chose. */
function litOnTheSchematic(canvas: Awaited<ReturnType<typeof litOnTheCanvas>>) {
  const { blueprint } = canvas;
  const drawn = document.createElement("div");
  drawn.innerHTML = schematicMarkup({ blueprint, kit: aKit, evaluation: evaluateBlueprint(blueprint, aKit, { read: () => "" }), chosen: canvas.chosen[0] ?? null, lineage: new Set(canvas.lit) });
  const ids = (selector: string) => [...drawn.querySelectorAll<HTMLElement>(selector)].map((module) => module.dataset["node"] ?? "").sort();
  return {
    aside: ids(".lc-module.aside"),
    lit: ids(".lc-module:not(.aside)"),
    wires: [...drawn.querySelectorAll<HTMLElement>(".lc-conduit.near")].map((conduit) => conduit.dataset["key"]?.replace(/^wire:/, "") ?? "").sort(),
  };
}

describe("the way a picture of the board is made, lit on the canvas and at the display alike", () => {
  beforeEach(() => {
    // jsdom lays nothing out, so it has nowhere to scroll to.
    Element.prototype.scrollIntoView ??= () => {};
  });
  afterEach(() => {
    for (const bench of made.splice(0)) bench.stop();
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it("is the same way for a number worked out by another node: the trend, what it stands on, and the wires into them; not the bars, nor a node no wire reaches", async () => {
    const canvas = await litOnTheCanvas("Each decade");
    expect([canvas.chosen, canvas.lit, canvas.aside]).toEqual([["t"], ["n", "place", "readout", "t"], ["bars", "lone"]]);
    expect(canvas.wires).toEqual(["n.place:place.value", "readout.value:t.per-ten", "t.table:n.table"]);
    const schematic = litOnTheSchematic(canvas);
    expect([schematic.lit, schematic.aside, schematic.wires]).toEqual([canvas.lit, canvas.aside, canvas.wires]);
  });

  it("is the same way for a chart, which draws what it shows itself", async () => {
    const canvas = await litOnTheCanvas("Nights a year");
    expect([canvas.chosen, canvas.lit, canvas.wires]).toEqual([["bars"], ["bars", "n", "place"], ["bars.table:n.table", "n.place:place.value"]]);
    const schematic = litOnTheSchematic(canvas);
    expect([schematic.lit, schematic.aside, schematic.wires]).toEqual([canvas.lit, canvas.aside, canvas.wires]);
  });
});
