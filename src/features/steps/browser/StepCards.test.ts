// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { el } from "../../../platform/browser/el";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { OpenBlueprint } from "../../../platform/workbench/OpenBlueprint";
import { workbenchSaid } from "../../../platform/workbench/workbenchSaid";
import { type Step, stepsOf } from "../stepsOf";
import { StepCards } from "./StepCards";

const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const stopped: (() => void)[] = [];

/** Waited on until it holds: a run comes a moment after what asked for it. */
async function until(holds: () => boolean): Promise<void> {
  for (let tries = 0; tries < 400 && !holds(); tries += 1) await settle();
  if (!holds()) throw new Error("it never came to hold");
}

/**
 * Some steps of a blueprint of the made-up nights drawn as a bench would draw
 * them, in a list of its own, numbered as it numbers them — here, in the
 * order it is handed them — and what it was asked to bring into view.
 */
function drawn(text: string, which: (steps: readonly Step[]) => readonly Step[] = (steps) => steps) {
  const setting = { kit: aKit, files: new FilesInBrowser(async () => ""), examples: [{ title: "Nights", slug: "nights", about: "", text }], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} };
  const brought: string[] = [];
  const list = el("ol", {});
  const home = el("section", { tabindex: -1 }, list);
  document.body.replaceChildren(home);
  let shown: readonly Step[] = [];
  let cards: StepCards | undefined;
  const draw = () => {
    shown = which(stepsOf(work.now, aKit));
    const elements = cards?.draw(shown, work.cards()) ?? [];
    // Moved only where the order changed, as a bench moves them: a step moved would lose the keyboard a hand has in it.
    if (elements.length !== list.children.length || elements.some((element, at) => list.children[at] !== element)) list.replaceChildren(...elements);
  };
  const work = new OpenBlueprint(setting, () => draw(), { positions: false });
  cards = new StepCards(work, aKit, setting, workbenchSaid, {
    numberOf: (node) => shown.findIndex((step) => step.node === node) + 1,
    bring: (node) => brought.push(node),
    render: () => draw(),
    home: () => home,
  });
  draw();
  work.wake();
  stopped.push(() => work.stop());
  return { list, work, cards, brought };
}

afterEach(() => {
  for (const stop of stopped.splice(0)) stop();
  document.body.replaceChildren();
});

describe("the steps of a blueprint, drawn as cards", () => {
  it("draws the steps it is handed in their order, each called by the number the bench gives it, and lets go of the cards of steps it is handed no longer", async () => {
    let some = false;
    const { list, work } = drawn('n = nights\nk = keep table: n column: year is: at-least value: 2002\nfit = trend table: k y: nights\nreadout "Each decade" value: fit.per-ten', (steps) => (some ? steps.slice(1) : steps));
    await until(() => (list.querySelector('[data-node="fit"] .st-gave')?.textContent ?? "") !== "");
    expect([...list.querySelectorAll(".st-step")].map((step) => `${step.querySelector(".st-number")?.textContent} ${step.getAttribute("data-node")}`)).toEqual(["1 n", "2 k", "3 fit"]);
    const kept = list.querySelector('[data-node="k"]');
    some = true;
    work.tell("drawn again");
    expect([...list.querySelectorAll(".st-step")].map((step) => `${step.querySelector(".st-number")?.textContent} ${step.getAttribute("data-node")}`)).toEqual(["1 k", "2 fit"]);
    expect(list.querySelector('[data-node="k"]'), "the same card, a hand's place in it kept").toBe(kept);
  });

  it("takes the reader to a step, saying why there and over the board while nothing else is said, the bench bringing it into view; and lets go of it", async () => {
    const { list, work, cards, brought } = drawn("n = nights\nfit = trend table: n y: nights");
    await until(() => (list.querySelector('[data-node="fit"] .st-gave')?.textContent ?? "") !== "");
    cards.land("fit", "Here it is worked out.");
    const note = list.querySelector<HTMLElement>('[data-node="fit"] .st-told');
    expect([brought, work.notice, note?.hidden, note?.textContent, list.querySelector(".st-landed")?.getAttribute("data-node")]).toEqual([["fit"], "Here it is worked out.", false, "Here it is worked out.", "fit"]);
    expect(cards.landed).toEqual({ node: "fit", said: "Here it is worked out." });
    expect([cards.unland(), cards.unland(), cards.landed]).toEqual([true, false, null]);
  });

  it("opens under a step what can come after it, one thing at a time, and closes it, the keyboard back on the button that opened it, at a press of the bench or once the blueprint changes under it", async () => {
    const { list, work, cards } = drawn("n = nights\nfit = trend table: n y: nights");
    await until(() => (list.querySelector('[data-node="fit"] .st-gave')?.textContent ?? "") !== "");
    const add = list.querySelector<HTMLButtonElement>('[data-node="n"] .st-add');
    add?.focus();
    add?.click();
    expect([list.querySelector('[data-node="n"] .st-chooser') !== null, add?.getAttribute("aria-expanded"), add?.title]).toEqual([true, "true", "Add a step here, after step 1: Nights"]);
    list.querySelector<HTMLButtonElement>('[data-node="n"] .st-more')?.click();
    expect([list.querySelector(".st-chooser"), list.querySelector(".st-menu") !== null], "the menu of the step in its place").toEqual([null, true]);
    expect([cards.closeOpen(), cards.closeOpen(), list.querySelector(".st-menu")]).toEqual([true, false, null]);
    add?.click();
    work.write("n", "place", "X4", true);
    expect([list.querySelector(".st-chooser"), add?.getAttribute("aria-expanded"), document.activeElement]).toEqual([null, "false", add]);
  });

  it("takes a word a step starts from off it as its box is rubbed out, so that it reads its own again", async () => {
    const { list, work } = drawn('n = nights\nf = formula table: n name: twice formula: "nights * 2"');
    await until(() => (list.querySelector('[data-node="f"] .st-gave')?.textContent ?? "") !== "");
    const rubOut = (node: string, label: string) => {
      const box = [...list.querySelectorAll<HTMLInputElement>(`[data-node="${node}"] input[type=text]`)].find((field) => field.getAttribute("aria-label") === label);
      if (!box) throw new Error(`no box ${label} on ${node}`);
      box.value = "";
      box.dispatchEvent(new Event("change", { bubbles: true }));
    };
    rubOut("f", "new column");
    expect(work.now.nodes.find((node) => node.id === "f")?.values, "back to result").not.toHaveProperty("name");
  });

  it("marks the steps a hand points at elsewhere, while it does", async () => {
    const { list, cards } = drawn("n = nights\nfit = trend table: n y: nights");
    cards.mark(new Set(["fit"]));
    expect([...list.querySelectorAll(".st-pointed")].map((step) => step.getAttribute("data-node"))).toEqual(["fit"]);
    cards.mark(new Set());
    expect(list.querySelectorAll(".st-pointed")).toHaveLength(0);
  });
});
