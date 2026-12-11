// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { el } from "../../../platform/browser/el";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { OpenBlueprint } from "../../../platform/workbench/OpenBlueprint";
import { workbenchSaid } from "../../../platform/workbench/said/workbenchSaid";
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
 * order it is handed them — and what it was asked to bring into view; those
 * the bench says change no answer said to.
 */
function drawn(text: string, which: (steps: readonly Step[]) => readonly Step[] = (steps) => steps, quiet: ReadonlySet<string> = new Set()) {
  const setting = { kit: aKit, files: new FilesInBrowser(async () => ""), examples: [{ title: "Nights", slug: "nights", about: "", text }], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} };
  const brought: string[] = [];
  const list = el("ol", {});
  const home = el("section", { tabindex: -1 }, list);
  document.body.replaceChildren(home);
  let shown: readonly Step[] = [];
  let cards: StepCards | undefined;
  const draw = () => {
    shown = which(stepsOf(work.now, aKit));
    const elements = cards?.draw(shown, work.cards(), quiet) ?? [];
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

  /** What the review of the keyboard found at the canvas and the display, and then of this bench: a press in Safari or on a phone gives the button pressed no keyboard, and what opened gave it back to the page's body, where the site's prompt takes a letter typed. */
  it("gives the keyboard back to the button that opened what is open under a step, the chooser or the step's menu, though the press gave it none, as Safari and a phone press a button", async () => {
    const { list, cards } = drawn("n = nights\nfit = trend table: n y: nights");
    await until(() => (list.querySelector('[data-node="fit"] .st-gave')?.textContent ?? "") !== "");
    const left: Record<string, string> = {};
    // The page is not moved to the button as it takes the keyboard: it was pressed where it stands.
    const focused = vi.spyOn(HTMLElement.prototype, "focus");
    for (const button of ["st-add", "st-more"]) {
      const pressed = list.querySelector<HTMLButtonElement>(`[data-node="n"] .${button}`)!;
      (document.activeElement as HTMLElement | null)?.blur();
      focused.mockClear();
      pressed.click();
      const moved = focused.mock.contexts.some((taker, at) => taker === pressed && JSON.stringify(focused.mock.calls[at]) !== JSON.stringify([{ preventScroll: true }]));
      const opened = list.querySelector(".st-chooser, .st-menu");
      const holding = opened?.contains(document.activeElement) === true;
      cards.closeOpen();
      left[button] = `${holding ? "held by what opened" : "not held"}, then ${document.activeElement === pressed ? "the button" : document.activeElement === document.body ? "the page's body" : (document.activeElement?.className ?? "nowhere")}${moved ? ", the page moved to it" : ""}`;
    }
    focused.mockRestore();
    expect(left).toEqual({ "st-add": "held by what opened, then the button", "st-more": "held by what opened, then the button" });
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

  it("says of each step the bench says changes no answer that it changes none, and of no other: in place of saying, of one a reader put in, that nothing reads it", async () => {
    const { list, work } = drawn('n = nights\nbars "Nights" table: n', undefined, new Set(["k", "mean"]));
    await until(() => (list.querySelector('[data-node="bars"] .st-gave')?.textContent ?? "") !== "");
    const quiet = "Changes no answer: what it gives goes to no picture on the board.";
    const step = (id: string, kind: string, values: Record<string, string> = {}) => ({ id, kind, x: 0, y: 0, values });
    const from = (id: string) => ({ from: { node: "n", pin: "table" }, to: { node: id, pin: "table" } });
    work.edit({ nodes: [...work.now.nodes, step("k", "keep", { column: "year", is: "at-least", value: "2002" }), step("mean", "summary")], wires: [...work.now.wires, from("k"), from("mean")] });
    await until(() => (list.querySelector('[data-node="mean"] .st-gave')?.textContent ?? "") !== "");
    const said = (id: string) => {
      const card = list.querySelector<HTMLElement>(`[data-node="${id}"]`);
      return [card?.classList.contains("st-quiet"), card?.querySelector<HTMLElement>(".st-quiet-said")?.hidden === false ? card.querySelector(".st-quiet-said")?.textContent : null, card?.querySelector<HTMLElement>(".st-applies")?.hidden];
    };
    expect([said("n"), said("bars"), said("k"), said("mean")]).toEqual([
      [false, null, true],
      [false, null, true],
      [true, quiet, true],
      [true, quiet, true],
    ]);
  });

  it("says what a step a reader put in applies to though it changes no answer, where a step after it reads it; and, of one nothing reads, that nothing does, where nothing is drawn for it to change", async () => {
    const step = (id: string, kind: string, values: Record<string, string> = {}) => ({ id, kind, x: 0, y: 0, values });
    const wire = (from: string, to: string) => ({ from: { node: from, pin: "table" }, to: { node: to, pin: "table" } });
    const applies = (list: HTMLElement, id: string) => {
      const line = list.querySelector<HTMLElement>(`[data-node="${id}"] .st-applies`);
      return line?.hidden === false ? line.textContent : null;
    };
    const quiet = drawn('n = nights\nbars "Nights" table: n', undefined, new Set(["k", "k2"]));
    await until(() => (quiet.list.querySelector('[data-node="bars"] .st-gave')?.textContent ?? "") !== "");
    quiet.work.edit({ nodes: [...quiet.work.now.nodes, step("k", "keep", { column: "year", is: "at-least", value: "2002" }), step("k2", "keep", { column: "year", is: "at-most", value: "2004" })], wires: [...quiet.work.now.wires, wire("n", "k"), wire("k", "k2")] });
    await until(() => (quiet.list.querySelector('[data-node="k2"] .st-gave')?.textContent ?? "") !== "");
    expect([applies(quiet.list, "k"), applies(quiet.list, "k2")], "the one read by the other").toEqual([expect.stringMatching(/^Applies to/), null]);
    const alone = drawn("n = nights");
    await until(() => (alone.list.querySelector('[data-node="n"] .st-gave')?.textContent ?? "") !== "");
    alone.work.edit({ nodes: [...alone.work.now.nodes, step("k", "keep", { column: "year", is: "at-least", value: "2002" })], wires: [...alone.work.now.wires, wire("n", "k")] });
    await until(() => (alone.list.querySelector('[data-node="k"] .st-gave')?.textContent ?? "") !== "");
    expect(applies(alone.list, "k")).toBe("Nothing after it uses what it gives.");
  });

  it("says nothing of changing no answer of a step whose trouble is to be mended first, as the canvas says what is wrong with a node alone", async () => {
    const { list } = drawn("n = nights\nmean = summary table: n column: nowhere", undefined, new Set(["mean"]));
    await until(() => list.querySelector('[data-node="mean"] .st-gave.trouble') !== null);
    expect([list.querySelectorAll(".st-quiet").length, list.querySelector<HTMLElement>('[data-node="mean"] .st-quiet-said')?.hidden]).toEqual([0, true]);
  });

  it("marks the steps a hand points at elsewhere, while it does", async () => {
    const { list, cards } = drawn("n = nights\nfit = trend table: n y: nights");
    cards.mark(new Set(["fit"]));
    expect([...list.querySelectorAll(".st-pointed")].map((step) => step.getAttribute("data-node"))).toEqual(["fit"]);
    cards.mark(new Set());
    expect(list.querySelectorAll(".st-pointed")).toHaveLength(0);
  });
});
