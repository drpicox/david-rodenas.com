// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { evaluateBlueprint } from "../../../platform/blueprint/evaluateBlueprint";
import { parseBlueprint } from "../../../platform/blueprint/parseBlueprint";
import { renderBlueprintSvg } from "../../../platform/blueprint/renderBlueprintSvg";
import { tidyBlueprint } from "../../../platform/blueprint/tidyBlueprint";
import type { BenchSetting } from "../../../platform/plugin/Bench";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { NodeView } from "../../../platform/workbench/browser/NodeView";
import { Workbench } from "../../../platform/workbench/browser/Workbench";
import { workbenchSaid } from "../../../platform/workbench/workbenchSaid";
import { LcarsConsole } from "./LcarsConsole";

/**
 * What a node says at its foot is worded in one place (`footOf`), but each
 * place that draws a node finds for itself the node that holds it back and
 * what that one is called, and hands it over: the still, from the nodes it
 * draws; the canvas, from its scene, to each node it draws; the display,
 * from the blueprint it shows, to the module asked. Nothing joins them to
 * say that they find the same one and call it the same, and they changed
 * together to name it by its title rather than by the name the text gives
 * it. Here one blueprint is drawn in each, with a node that answers, one
 * that cannot run, two held back by it, one after the other, and one with
 * nothing wired into it.
 */
const TEXT = ["n = nights", 'mine = your-data "Your numbers" text: ""', "fit = trend table: mine", 'readout "Each decade" value: fit.per-ten', 'bars "Nothing yet"'].join("\n");
const IDS = ["n", "mine", "fit", "readout", "bars"];
const read = () => "";
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const setting = (): BenchSetting => ({ kit: aKit, files: new FilesInBrowser(async () => ""), examples: [{ title: "Feet", slug: "feet", about: "", text: TEXT }], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
const made: { stop(): void }[] = [];

/** What the still says at the foot of each node, whole, where it is cut to fit. */
function inTheStill(): string[] {
  const blueprint = tidyBlueprint(parseBlueprint(TEXT, aKit).blueprint, aKit);
  const holder = document.createElement("div");
  holder.innerHTML = renderBlueprintSvg(blueprint, aKit, evaluateBlueprint(blueprint, aKit, { read }), read);
  return IDS.map((id) => {
    const foot = holder.querySelector(`.bp-node[data-node="${id}"] .foot`);
    return foot?.querySelector("title")?.textContent ?? foot?.textContent ?? "";
  });
}

/** What the canvas says at the foot of each node, once the blueprint has run. */
async function onTheCanvas(): Promise<string[]> {
  const bench = new Workbench(setting());
  made.push(bench);
  document.body.replaceChildren(bench.element);
  bench.wake();
  await settle();
  return IDS.map((id) => bench.element.querySelector(`.wb-node[data-node="${id}"] .wb-foot`)?.textContent ?? "");
}

/** What the display says of each module, asked. */
async function atTheDisplay(): Promise<string[]> {
  const bench = new LcarsConsole(setting());
  made.push(bench);
  document.body.replaceChildren(bench.element);
  bench.wake();
  await settle();
  return IDS.map((id) => {
    bench.element.querySelector<HTMLButtonElement>(`.lc-module[data-node="${id}"]`)?.click();
    return bench.element.querySelector(".lc-query-said")?.textContent ?? "";
  });
}

/** What each node says, drawn alone as the canvas draws it, handed the node that holds it back by the title that node is drawn under. */
function drawnAlone(): string[] {
  const { blueprint } = parseBlueprint(TEXT, aKit);
  const evaluation = evaluateBlueprint(blueprint, aKit, { read });
  const hands = { write: () => {}, promote: () => {}, rename: () => {}, peek: () => {} };
  const views = new Map(blueprint.nodes.map((node) => [node.id, new NodeView(aKit, node.id, hands, workbenchSaid)]));
  const show = (holder?: (id: string) => string) =>
    blueprint.nodes.forEach((node) => {
      const result = evaluation.get(node.id);
      const by = result?.state === "blocked" ? result.by : undefined;
      views.get(node.id)?.show({ node, result, wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected: false, ...(by && holder && { holder: holder(by) }) });
    });
  show();
  const titles = new Map([...views].map(([id, view]) => [id, view.element.querySelector(".wb-title")?.textContent ?? ""]));
  show((id) => titles.get(id) ?? "");
  return IDS.map((id) => views.get(id)?.element.querySelector(".wb-foot")?.textContent ?? "");
}

describe("the foot of a node, wherever it is drawn", () => {
  beforeEach(() => {
    // jsdom lays nothing out, so it has nowhere to scroll to.
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Element.prototype.scrollIntoView ??= () => {};
  });
  afterEach(() => {
    for (const bench of made.splice(0)) bench.stop();
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it("says the same in the still, on the canvas, at the display and drawn alone, and names the node that holds another back, however far along, by the title it is drawn under", async () => {
    const still = inTheStill();
    expect(still).toEqual(["5 rows · year, nights", "paste a table: a first line of names, then a line a row", "held back by Your numbers", "held back by Your numbers", "choose where it reads its table from"]);
    expect(await onTheCanvas(), "on the canvas").toEqual(still);
    expect(await atTheDisplay(), "at the display").toEqual(still);
    expect(drawnAlone(), "drawn alone").toEqual(still);
  });
});
