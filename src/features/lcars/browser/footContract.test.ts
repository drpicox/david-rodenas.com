// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { noAnswerOf } from "../../../platform/blueprint/answers/noAnswerOf";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { renderBlueprintSvg } from "../../../platform/blueprint/still/renderBlueprintSvg";
import { tidyBlueprint } from "../../../platform/blueprint/layout/tidyBlueprint";
import type { BenchSetting } from "../../../platform/plugin/Bench";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { NodeView } from "../../../platform/workbench/browser/NodeView";
import { Workbench } from "../../../platform/workbench/browser/Workbench";
import { footSaid } from "../../../platform/workbench/said/footSaid";
import { workbenchSaid } from "../../../platform/workbench/said/workbenchSaid";
import { LcarsConsole } from "./LcarsConsole";
import { QueryView } from "./QueryView";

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
 * nothing wired into it. Each finds for itself, too, which nodes are on the
 * way to no answer of the board, and says so first: the one that answers
 * reads into nothing. Where the canvas and the display word it, the bench's
 * phrasebook (`footSaid`) and the module asked (`QueryView`), each is also
 * handed what the others find, and words it the same.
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
  const quiet = noAnswerOf(blueprint, aKit);
  const show = (holder?: (id: string) => string) =>
    blueprint.nodes.forEach((node) => {
      const result = evaluation.get(node.id);
      const by = result?.state === "blocked" ? result.by : undefined;
      views.get(node.id)?.show({ node, result, wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected: false, changesNoAnswer: quiet.has(node.id), ...(by && holder && { holder: holder(by) }) });
    });
  show();
  const titles = new Map([...views].map(([id, view]) => [id, view.element.querySelector(".wb-title")?.textContent ?? ""]));
  show((id) => titles.get(id) ?? "");
  return IDS.map((id) => views.get(id)?.element.querySelector(".wb-foot")?.textContent ?? "");
}

/** The holder's title and whether it changes no answer, for each node, as a place that draws them finds them, and what was made of each. */
function found() {
  const { blueprint } = parseBlueprint(TEXT, aKit);
  const evaluation = evaluateBlueprint(blueprint, aKit, { read });
  const quiet = noAnswerOf(blueprint, aKit);
  const titleOf = (id: string) => {
    const node = blueprint.nodes.find((each) => each.id === id);
    return node?.title ?? aKit.kinds.get(node?.kind ?? "")?.title ?? id;
  };
  return blueprint.nodes.map((node) => {
    const result = evaluation.get(node.id);
    return { node, result, noAnswer: quiet.has(node.id), ...(result?.state === "blocked" && { holder: titleOf(result.by) }) };
  });
}

/** What the bench's phrasebook words at the foot of each node, handed what the canvas finds. */
function wordedByTheBench(): string[] {
  return found().map(({ node, result, holder, noAnswer }) => footSaid(result, node.kind, workbenchSaid, holder, noAnswer).said);
}

/** What the module asked says, drawn alone as the display draws it, handed what the display finds. */
function askedAlone(): string[] {
  const view = new QueryView(aKit, { write: () => {}, promote: () => {}, go: () => {}, follow: () => {}, remove: () => {}, feed: () => {}, cut: () => {}, readFrom: () => {} });
  return found().map(({ node, result, holder, noAnswer }) => {
    view.show({ node, result, from: new Map(), editors: new Map(), next: [], sources: () => [], noAnswer, ...(holder && { holder }) });
    return view.element.querySelector(".lc-query-said")?.textContent ?? "";
  });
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

  it("says the same in the still, on the canvas, at the display and drawn alone: names the node that holds another back, however far along, by the title it is drawn under, and says first that one on the way to no answer changes none", async () => {
    const still = inTheStill();
    expect(still).toEqual(["changes no answer · 5 rows · year, nights", "paste a table: a first line of names, then a line a row", "held back by Your numbers", "held back by Your numbers", "choose where it reads its table from"]);
    expect(await onTheCanvas(), "on the canvas").toEqual(still);
    expect(await atTheDisplay(), "at the display").toEqual(still);
    expect(drawnAlone(), "drawn alone").toEqual(still);
    expect(wordedByTheBench(), "worded by the bench").toEqual(still);
    expect(askedAlone(), "asked alone").toEqual(still);
  });
});
