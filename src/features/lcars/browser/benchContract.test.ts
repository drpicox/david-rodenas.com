// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { type Example, examplesOf } from "../../../platform/blueprint/text/examplesOf";
import { kitOf } from "../../../platform/blueprint/kitOf";
import type { NodeKind } from "../../../platform/blueprint/NodeKind";
import { Site } from "../../../platform/content/Site";
import { renderDocument } from "../../../platform/page/renderDocument";
import type { Bench, BenchMaker, BenchSetting, Yours } from "../../../platform/plugin/Bench";
import { mountTerminal } from "../../../platform/shell/browser/mountTerminal";
import { blueprintKitOf } from "../../../platform/plugin/blueprintKitOf";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { mountWorkbench } from "../../../platform/workbench/browser/mountWorkbench";
import { Workbench } from "../../../platform/workbench/browser/Workbench";
import { workbenchSaid } from "../../../platform/workbench/said/workbenchSaid";
import { allFeatures } from "../../allFeatures";
import { LcarsConsole } from "./LcarsConsole";

/**
 * A blueprint in a page opens at one of two benches — the frame's workbench,
 * or this display behind its flag — and whoever puts one there asks no more
 * of it than a bench. What the page counts on of any bench, whichever it is,
 * is held beside the list of features, of every bench the site has
 * (features/benchPromises.test.ts). What the page counts on of these two
 * besides — a board, a canvas or a schematic, a whole window, New — has to
 * hold of both, and nothing joins them to say so: each is written apart, and
 * each has broken these promises in its own way. Here they are held of both,
 * where breaking one fails.
 */
const BENCHES: Readonly<Record<string, BenchMaker>> = { "the workbench": (setting) => new Workbench(setting), "the display": (setting) => new LcarsConsole(setting) };
const site = new Site([{ file: "index.md", markdown: "---\ntitle: Home\n---\n# Home\n\nHello." }]);
const NIGHTS = { title: "Nights", slug: "nights", about: "", text: 'place = dial "Station" value: X4\nn = nights place: place\nbars "Nights a year" table: n' };

/** The page the build writes, its prompt wired as the composition root wires it, and a bench on it with the page's blueprints, and what else it is set with. */
function onAPage(make: BenchMaker, examples: readonly Example[] = [NIGHTS], more: Partial<BenchSetting> = {}): { bench: Bench; prompt: HTMLInputElement } {
  const home = site.at("/");
  if (!home) throw new Error("no page at /");
  const html = renderDocument(site, home, { origin: "https://example.com" });
  document.replaceChild(document.adoptNode(new DOMParser().parseFromString(html, "text/html").documentElement), document.documentElement);
  mountTerminal(site, "/");
  const bench = make({ kit: aKit, files: new FilesInBrowser(async () => ""), examples, own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {}, ...more });
  document.querySelector("main")?.append(bench.element);
  const prompt = document.querySelector<HTMLInputElement>(".terminal form.prompt input");
  if (!prompt) throw new Error("no prompt on the page");
  return { bench, prompt };
}

/**
 * Anna's state, from the study of the blueprints: a filter, turned on the
 * board, that leaves a trend a single year to go through, so that the
 * number it gives cannot be worked out.
 */
const ONE_YEAR: Example = {
  title: "One year",
  slug: "one-year",
  about: "",
  text: ['from = dial "From" value: 2003', "n = nights", "some = keep table: n column: year is: at-least value: from", "fit = trend table: some y: nights", 'readout "Each decade" value: fit.per-ten', 'bars "Nights a year" table: some'].join("\n"),
};
/** A number kept in a file of its own, which a dial says which. */
const far: NodeKind = {
  name: "far",
  title: "Far",
  role: "source",
  shelf: "Test",
  summary: "a number kept in a file of its own",
  inputs: [{ name: "at", label: "at", type: "text", initial: "seven" }],
  outputs: [{ name: "value", label: "value", type: "number" }],
  run: ({ at }, { read }) => ({ outputs: { value: Number(read(`/data/${String(at)}.txt`)) } }),
};
const FAR: Example = { title: "Far", slug: "far", about: "", text: 'at = dial "At" value: seven\nv = far at: at\nreadout "The number" value: v' };
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
/** Waited on, a settle at a time, until it holds: a run comes a moment after what asked for it, or a file after it was asked for, and on a busy machine later than one settle, where a check made while other work ran found the picture still fetching. */
async function until(holds: () => boolean): Promise<void> {
  for (let tries = 0; tries < 200 && !holds(); tries += 1) await settle();
  if (!holds()) throw new Error("it never came to hold");
}
const Pointer = (window.PointerEvent ?? MouseEvent) as typeof MouseEvent;
/** A node chosen as a hand chooses it: at the canvas, its title pressed and let go of where it was pressed; at the display, its module pressed. */
function chooseNode(bench: Bench, node: string): void {
  const module = bench.element.querySelector<HTMLElement>(`.lc-module[data-node="${node}"]`);
  if (module) return module.click();
  bench.element.querySelector(`.wb-node[data-node="${node}"] .wb-head`)?.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0 }));
  bench.element.querySelector(".wb-canvas")?.dispatchEvent(new Pointer("pointerup", { bubbles: true, button: 0 }));
}
/** The first dial of a bench's board turned to a value, as a hand does. */
/** The mean of the nights of the years kept from a year a dial says: 14 from 2000, 16 from 2002. */
const MEAN: Example = {
  title: "Mean",
  slug: "mean",
  about: "",
  text: ['from = dial "From" value: 2000', "n = nights", "some = keep table: n column: year is: at-least value: from", "s = summary table: some column: nights", 'readout "The mean" value: s.mean', 'bars "Nights a year" table: some'].join("\n"),
};

function turn(bench: Bench, value: string): void {
  const control = bench.element.querySelector<HTMLInputElement | HTMLSelectElement>(".wb-dial select, .wb-dial input");
  if (!control) throw new Error("no dial on the board");
  control.value = value;
  control.dispatchEvent(new Event("input", { bubbles: true }));
  control.dispatchEvent(new Event("change", { bubbles: true }));
}

describe("what the page counts on of a bench, whichever it is", () => {
  beforeEach(() => {
    // jsdom lays nothing out, so it has nowhere to scroll to.
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Element.prototype.scrollIntoView ??= () => {};
  });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} keeps on its board the last picture there was, greyed, in place, while a step before it cannot run, says which and why, never that it is fetching, and takes a reader to that step`, async () => {
      const { bench } = onAPage(make, [ONE_YEAR]);
      bench.wake();
      await settle();
      const card = () => bench.element.querySelector<HTMLElement>('.bp-card[data-key="card:readout"]');
      const number = card()?.querySelector(".bp-readout");
      expect([number?.querySelector(".value")?.textContent, number?.querySelector(".way")?.textContent], "a trend's change, with its sign and which way it goes").toEqual(["+20", "more each decade"]);
      turn(bench, "2004");
      await settle();
      expect([card()?.className, card()?.querySelector(".bp-readout")], "the number kept, greyed, and marked as what the turn changed").toEqual(["bp-card unpainted stale changed", number]);
      expect(card()?.querySelector(".bp-problem")?.textContent).toBe("Held back: Trend cannot run — a trend needs nights for at least two different years, and has only 2004 Find Trend");
      expect(bench.element.querySelector(".wb-board")?.textContent).not.toMatch(/fetching/i);
      card()?.querySelector<HTMLButtonElement>(".bp-problem button")?.click();
      expect(bench.element.querySelector('.wb-node.selected, .lc-module[aria-pressed="true"]')?.getAttribute("data-node"), "the step, chosen").toBe("fit");
      turn(bench, "2003");
      await settle();
      expect([card()?.className, card()?.querySelector(".bp-problem")?.textContent, card()?.querySelector(".bp-readout")], "worked out again, where it stood").toEqual(["bp-card changed", "", number]);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} says on its board that a picture is fetching its data only while a file is on its way, over the last picture there was, which the file, once come, paints over where it stands`, async () => {
      const asked = new Map<string, (text: string) => void>();
      const files = new FilesInBrowser((path) => new Promise<string>((resolve) => asked.set(path, resolve)));
      const { bench } = onAPage(make, [FAR], { kit: kitOf([...aKit.kinds.values(), far], [...aKit.types.values()]), files });
      bench.wake();
      const card = () => bench.element.querySelector<HTMLElement>('.bp-card[data-key="card:readout"]');
      await until(() => asked.has("/data/seven.txt") && card()?.classList.contains("waiting") === true);
      expect([card()?.className, card()?.querySelector(".bp-problem")?.textContent], "nothing yet to keep").toEqual(["bp-card waiting", "Fetching its data…"]);
      asked.get("/data/seven.txt")?.("7");
      await until(() => card()?.querySelector(".bp-readout") != null);
      const number = card()?.querySelector(".bp-readout");
      expect([card()?.className, number?.textContent]).toEqual(["bp-card", "7"]);
      turn(bench, "eight");
      await until(() => asked.has("/data/eight.txt") && card()?.classList.contains("waiting") === true);
      expect([card()?.className, card()?.querySelector(".bp-problem")?.textContent, card()?.querySelector(".bp-readout")], "the last number kept while the next comes").toEqual(["bp-card waiting stale", "Fetching its data…", number]);
      asked.get("/data/eight.txt")?.("8");
      await until(() => card()?.classList.contains("waiting") === false);
      expect([card()?.className, card()?.querySelector(".bp-problem")?.textContent, card()?.querySelector(".bp-readout"), number?.textContent], "marked once the file has come, and not while it was on its way").toEqual(["bp-card changed", "", number, "8"]);
      bench.stop();
    });

  /** What David asked of the blueprints: words that can be shown on the pictures, written as a reader writes anything else on a blueprint. */
  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} lets a reader write words of their own under a picture, its caption, where the picture's other inputs are written: said under it on the board, kept as theirs in the blueprint's text, and taken back whole by one Undo`, async () => {
      const kept: (string | null)[] = [];
      const { bench } = onAPage(make, [NIGHTS], { own: { get: () => null, set: (_, text) => void kept.push(text) } });
      bench.wake();
      await settle();
      const words = () => bench.element.querySelector('.bp-card[data-key="card:bars"] .bp-words')?.textContent ?? null;
      // On the canvas the field stands on the node; at the display, on the module once it is chosen.
      bench.element.querySelector<HTMLElement>('.lc-module[data-node="bars"]')?.click();
      const field = () => bench.element.querySelector<HTMLInputElement>('.wb-node[data-node="bars"] input[aria-label="caption"], .lc-take[data-pin="caption"] input[aria-label="caption"]');
      field()?.focus();
      for (const typed of ["Made up", "Made up: two more each year."]) {
        field()!.value = typed;
        field()!.dispatchEvent(new Event("input", { bubbles: true }));
      }
      field()!.dispatchEvent(new Event("change", { bubbles: true }));
      await settle();
      expect([words(), kept.at(-1)], "said under the picture, and kept").toEqual(["Made up: two more each year.", expect.stringContaining('bars "Nights a year" table: n caption: "Made up: two more each year."')]);
      const undo = bench.element.querySelector<HTMLButtonElement>('button[title^="Undo"]')!;
      expect(undo.title, "by the part of the picture's sentence that holds them").toBe("Undo: Nights a year: captioned Made up: two more each year. (Ctrl+Z)");
      undo.click();
      await settle();
      expect([words(), field()?.value, kept.at(-1), undo.disabled], "taken back whole").toEqual([null, "", null, true]);
      bench.stop();
    });

  /** The review of the captions found a caption of two lines, from a link, shown glued into one in its field of one line, and glued so for good by a word typed there. */
  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} shows a caption written on two lines, in the text or a link, in its field of one line as the board says it, so that a word added there joins none`, async () => {
      const twoLines: Example = { ...NIGHTS, text: NIGHTS.text.replace("table: n", 'table: n caption: "Faint: not measured whole.\\nThe line: the whole years."') };
      const { bench } = onAPage(make, [twoLines]);
      bench.wake();
      await settle();
      bench.element.querySelector<HTMLElement>('.lc-module[data-node="bars"]')?.click();
      const field = () => bench.element.querySelector<HTMLInputElement>('.wb-node[data-node="bars"] input[aria-label="caption"], .lc-take[data-pin="caption"] input[aria-label="caption"]');
      const words = () => bench.element.querySelector('.bp-card[data-key="card:bars"] .bp-words')?.textContent ?? null;
      expect([field()?.value, words()]).toEqual(["Faint: not measured whole. The line: the whole years.", "Faint: not measured whole. The line: the whole years."]);
      field()?.focus();
      field()!.value = `${field()!.value} Mine.`;
      field()!.dispatchEvent(new Event("input", { bubbles: true }));
      field()!.dispatchEvent(new Event("change", { bubbles: true }));
      await settle();
      expect([field()?.value, words()], "a word added, and nothing glued").toEqual(["Faint: not measured whole. The line: the whole years. Mine.", "Faint: not measured whole. The line: the whole years. Mine."]);
      bench.stop();
    });

  /** What David asked of the blueprints: words on the blueprint being made, which the board shows where its answers are. */
  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} lets a reader add a note by its name and write words in it, which the board shows among the pictures as they were written, kept as theirs; one Undo takes the words back, and the note off the board`, async () => {
      const kept: (string | null)[] = [];
      const { bench } = onAPage(make, [NIGHTS], { own: { get: () => null, set: (_, text) => void kept.push(text) } });
      bench.wake();
      await settle();
      const add = bench.element.querySelector<HTMLButtonElement>('button[title^="Add a"]')!;
      add.focus();
      add.click();
      const search = document.activeElement as HTMLInputElement;
      search.value = "note";
      search.dispatchEvent(new Event("input", { bubbles: true }));
      search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      await settle();
      // On the canvas the box of words stands on the note; at the display, in the module asked.
      const box = () => bench.element.querySelector<HTMLTextAreaElement>('.wb-node[data-node="note"] textarea, .lc-take[data-pin="text"] textarea');
      if (!box()) bench.element.querySelector<HTMLElement>('.lc-module[data-node="note"]')?.click();
      box()!.focus();
      box()!.value = "Turn the station: the bars move.";
      box()!.dispatchEvent(new Event("input", { bubbles: true }));
      box()!.dispatchEvent(new Event("change", { bubbles: true }));
      await settle();
      const words = () => bench.element.querySelector('.bp-card.note[data-key="card:note"] .bp-words')?.textContent ?? null;
      expect([words(), kept.at(-1)], "on the board, and kept").toEqual(["Turn the station: the bars move.", expect.stringContaining('note text: "Turn the station: the bars move."')]);
      const undo = bench.element.querySelector<HTMLButtonElement>('button[title^="Undo"]')!;
      undo.click();
      await settle();
      expect([words(), box()?.value, bench.element.querySelectorAll(".bp-card.note").length], "taken back whole").toEqual([null, "", 0]);
      bench.stop();
    });

  /** The review of the notes found one meant for the first picture standing after the last, and its box, from the keyboard, forty-six Tab presses away. */
  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} puts a note added with a picture chosen right after it, on the board and in the text, and hands the keyboard to its box, to be written in at once`, async () => {
      const kept: (string | null)[] = [];
      const two: Example = { ...NIGHTS, text: `${NIGHTS.text}\nt = trend table: n y: nights\nreadout "Each decade" value: t.per-ten` };
      const { bench } = onAPage(make, [two], { own: { get: () => null, set: (_, text) => void kept.push(text) } });
      bench.wake();
      await settle();
      chooseNode(bench, "bars");
      const add = bench.element.querySelector<HTMLButtonElement>('button[title^="Add a"]')!;
      add.focus();
      add.click();
      const search = document.activeElement as HTMLInputElement;
      search.value = "note";
      search.dispatchEvent(new Event("input", { bubbles: true }));
      search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      await settle();
      const box = bench.element.querySelector<HTMLTextAreaElement>('.wb-node[data-node="note"] textarea, .lc-take[data-pin="text"] textarea');
      expect([box !== null, document.activeElement === box], "the keyboard in its box").toEqual([true, true]);
      box!.value = "The bars: a year each.";
      box!.dispatchEvent(new Event("input", { bubbles: true }));
      box!.dispatchEvent(new Event("change", { bubbles: true }));
      await settle();
      expect([...bench.element.querySelectorAll(".bp-card")].map((card) => card.getAttribute("data-key")), "on the board, right after the picture chosen").toEqual(["card:bars", "card:note", "card:readout"]);
      const lines = (kept.at(-1) ?? "").split("\n");
      expect(lines.findIndex((line) => line.startsWith("note")), "in the text, under its line").toBe(lines.findIndex((line) => line.startsWith("bars")) + 1);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} takes the whole window as a dialog named after the blueprint, the rest of the page out of reach, its way back first among its buttons; Escape lets go of the help before it gives the page back, the keyboard on the button that took it there`, async () => {
      const { bench, prompt } = onAPage(make);
      const buttons = () => [...bench.element.querySelectorAll<HTMLButtonElement>('[role="toolbar"] button')].filter((button) => !button.hidden);
      const full = bench.element.querySelector<HTMLButtonElement>('button[title$="(Esc gives the page back)"]')!;
      const title = document.title;
      full.focus();
      full.click();
      expect([bench.element.getAttribute("role"), bench.element.getAttribute("aria-modal"), bench.element.getAttribute("aria-label"), document.title]).toEqual(["dialog", "true", "Nights", "Editing: Nights"]);
      expect(prompt.closest("[inert]"), "the prompt, out of reach").not.toBeNull();
      expect(buttons()[0]?.title).toBe("Back to the page (Esc)");
      expect(buttons()).not.toContain(full);
      bench.element.querySelector<HTMLButtonElement>('button[title^="Help"]')?.click();
      const key = () => document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      key();
      expect([bench.element.querySelector("[role=dialog]"), bench.element.getAttribute("role")], "the help let go of, the window kept").toEqual([null, "dialog"]);
      const back = new Promise((resolve) => window.addEventListener("popstate", () => setTimeout(resolve, 0), { once: true }));
      key();
      await back;
      expect([bench.element.hasAttribute("role"), prompt.closest("[inert]"), document.title, document.activeElement === full]).toEqual([false, null, title, true]);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} names every button it shows words on by those words, in the page and on the whole window, so that a reader who speaks to the page, or hears it, can press it by what it says`, async () => {
      const { bench } = onAPage(make, [NIGHTS, { title: "Bars", slug: "bars", about: "", text: "m = nights\nbars table: m" }]);
      bench.wake();
      await new Promise((resolve) => setTimeout(resolve, 5));
      const words = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
      // What a button shows, without what it hides from a reader who hears it: the numbers on a key of the display.
      const shown = (button: HTMLButtonElement) => {
        const seen = button.cloneNode(true) as HTMLElement;
        for (const hidden of seen.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
        return words(seen.textContent ?? "");
      };
      const unnamed = () =>
        [...bench.element.querySelectorAll<HTMLButtonElement>("button")]
          .filter((button) => shown(button) !== "")
          .filter((button) => !` ${words(button.getAttribute("aria-label") ?? button.textContent ?? "")} `.includes(` ${shown(button)} `))
          .map((button) => `${shown(button)} named ${JSON.stringify(button.getAttribute("aria-label"))}`);
      const inPage = unnamed();
      bench.element.querySelector<HTMLButtonElement>(".wb-full-button, .lc-key-full")?.click();
      expect([...new Set([...inPage, ...unnamed()])]).toEqual([]);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} leaves the keyboard in the page on a dial of its board on Escape, where the reader sees it, and not on a canvas a screen away`, async () => {
      const { bench } = onAPage(make);
      bench.wake();
      await new Promise((resolve) => setTimeout(resolve, 5));
      const dial = bench.element.querySelector<HTMLElement>(".wb-dial select, .wb-dial input");
      if (!dial) throw new Error("no dial on the board");
      dial.focus();
      dial.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      expect(document.activeElement).toBe(dial);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} takes back what a dial was turned to with Ctrl+Z in the dial itself, and brings it again with Ctrl+Shift+Z, the keyboard left there; but leaves Ctrl+Z pressed in a panel over it to the panel`, async () => {
      const { bench } = onAPage(make);
      bench.wake();
      await new Promise((resolve) => setTimeout(resolve, 5));
      const dial = () => bench.element.querySelector<HTMLSelectElement>(".wb-dial select")!;
      const key = (where: Element, held: KeyboardEventInit) => where.dispatchEvent(new KeyboardEvent("keydown", { key: "z", bubbles: true, cancelable: true, ...held }));
      dial().focus();
      dial().value = "WU";
      dial().dispatchEvent(new Event("change", { bubbles: true }));
      bench.element.querySelector<HTMLButtonElement>('button[title^="Help"]')!.click();
      key(bench.element.querySelector("[role=dialog] button")!, { ctrlKey: true });
      expect(dial().value, "Ctrl+Z in the help").toBe("WU");
      bench.element.querySelector<HTMLButtonElement>('button[title^="Help"]')!.click();
      dial().focus();
      key(dial(), { ctrlKey: true });
      expect([dial().value, document.activeElement === dial()], "Ctrl+Z in the dial").toEqual(["X4", true]);
      key(dial(), { ctrlKey: true, shiftKey: true });
      expect([dial().value, document.activeElement === dial()], "Ctrl+Shift+Z in the dial").toEqual(["WU", true]);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} keeps what was done to each of the page's blueprints while another is open: opened again from the examples, Undo still takes back its last change`, async () => {
      const { bench } = onAPage(make, [NIGHTS, { title: "Bars", slug: "bars", about: "", text: "m = nights\nbars table: m" }]);
      bench.wake();
      await new Promise((resolve) => setTimeout(resolve, 5));
      const dial = () => bench.element.querySelector<HTMLSelectElement>(".wb-dial select");
      const undo = () => bench.element.querySelector<HTMLButtonElement>('button[title^="Undo"]')!;
      const choose = (title: string) => {
        bench.element.querySelector<HTMLButtonElement>('button[title^="Open another"]')!.click();
        [...bench.element.querySelectorAll<HTMLButtonElement>("[role=dialog] li button")].find((button) => button.querySelector("strong")?.textContent === title)!.click();
      };
      dial()!.value = "WU";
      dial()!.dispatchEvent(new Event("change", { bubbles: true }));
      choose("Bars");
      expect([dial(), undo().disabled], "Bars, with nothing done to it").toEqual([null, true]);
      choose("Nights");
      expect([dial()?.value, undo().disabled]).toEqual(["WU", false]);
      undo().click();
      expect([dial()?.value, undo().disabled]).toEqual(["X4", true]);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} names what Undo would take back and Redo do again, says what each did, says beside Reset whose the blueprint is, and marks with ● among the examples each the reader changed`, async () => {
      const { bench } = onAPage(make, [NIGHTS, { title: "Bars", slug: "bars", about: "", text: "m = nights\nbars table: m" }]);
      bench.wake();
      await settle();
      const titleOf = (name: string) => bench.element.querySelector<HTMLButtonElement>(`button[title^="${name}"]`)?.title;
      const whose = () => bench.element.querySelector<HTMLElement>(".wb-whose, .lc-whose");
      const said = () => bench.element.querySelector(".wb-status, .lc-status")?.textContent?.trim();
      const examples = () => {
        bench.element.querySelector<HTMLButtonElement>('button[title^="Open another"]')!.click();
        return [...bench.element.querySelectorAll<HTMLButtonElement>("[role=dialog] li button")];
      };
      const choose = (title: string) => examples().find((button) => button.querySelector("strong")?.textContent === title)!.click();
      /** Which of the examples are marked yours, read off the list, which is put away again. */
      const marked = () => {
        const listed = examples().map((button) => [button.querySelector("strong")?.textContent, button.querySelector(".wb-mine")?.getAttribute("aria-label") ?? null]);
        bench.element.querySelector<HTMLButtonElement>('button[title^="Open another"]')!.click();
        return listed;
      };
      expect([titleOf("Undo"), titleOf("Redo"), whose()?.textContent, whose()?.dataset["whose"]], "as the page wrote it").toEqual(["Undo (Ctrl+Z)", "Redo (Ctrl+Shift+Z)", "the page's own", "page"]);
      turn(bench, "WU");
      expect([titleOf("Undo"), whose()?.textContent, whose()?.title]).toEqual(["Undo: Station set to Badalona (Ctrl+Z)", "yours", workbenchSaid.whose.yours.about]);
      expect(marked(), "one neither opened nor kept, the reader's nowhere").toEqual([["Nights", "yours"], ["Bars", null]]);
      choose("Bars");
      expect(whose()?.textContent, "another, as the page wrote it").toBe("the page's own");
      expect(marked(), "once another is open").toEqual([["Nights", "yours"], ["Bars", null]]);
      choose("Nights");
      expect([whose()?.textContent, titleOf("Undo")], "opened again").toEqual(["yours", "Undo: Station set to Badalona (Ctrl+Z)"]);
      bench.element.querySelector<HTMLButtonElement>('button[title^="Undo"]')!.click();
      expect([said(), titleOf("Redo"), whose()?.textContent]).toEqual(["Undone: Station set to Badalona. Redo does it again.", "Redo: Station set to Badalona (Ctrl+Shift+Z)", "the page's own"]);
      bench.element.querySelector<HTMLButtonElement>('button[title^="Redo"]')!.click();
      expect([said(), whose()?.textContent]).toEqual(["Done again: Station set to Badalona. Undo takes it back.", "yours"]);
      bench.element.querySelector<HTMLButtonElement>('button[title^="Reset"]')!.click();
      expect([whose()?.textContent, titleOf("Undo")], "Reset").toEqual(["the page's own", "Undo: Reset (Ctrl+Z)"]);
      expect(marked(), "none changed").toEqual([["Nights", null], ["Bars", null]]);
      bench.element.querySelector<HTMLButtonElement>('button[title^="Help"]')!.click();
      const help = new Map([...bench.element.querySelectorAll("[role=dialog] li")].map((line) => [line.querySelector("strong")?.textContent, line.textContent?.slice((line.querySelector("strong")?.textContent?.length ?? 0) + 1)]));
      // Each says its keys apart, last: Undo is the pad, and Ctrl+Z among the keys.
      expect([help.get("Undo"), help.get("Ctrl+Z")], "its help").toEqual([expect.stringMatching(/^takes back the last thing done, which it names, pointed at, and the line says once it has\b/), expect.stringMatching(/^undoes, as Undo does, in a field too\b/)]);
      expect(help.get("Reset")).toBe("goes back to the blueprint as the page wrote it. Beside it is whose the one open is: the page's own; from a link, as a link carried it, until you change it; or yours, which this browser keeps and ● marks among the Examples.");
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name}, given the page back by the browser's Back, a phone's gesture among them, puts away the menu and the help opened on the whole window, and keeps the text open with what was typed in it`, async () => {
      const { bench } = onAPage(make);
      const pressed = (title: string) => bench.element.querySelector<HTMLButtonElement>(`button[title^="${title}"]`)!.click();
      const full = bench.element.querySelector<HTMLButtonElement>('button[title$="(Esc gives the page back)"]')!;
      const leftAfter = async (open: () => void) => {
        full.click();
        open();
        const back = new Promise((resolve) => window.addEventListener("popstate", () => setTimeout(resolve, 0), { once: true }));
        window.history.back();
        await back;
        return bench.element.hasAttribute("role");
      };
      expect(await leftAfter(() => pressed("Add a")), "left").toBe(false);
      expect(bench.element.querySelector(".wb-menu"), "the menu").toBeNull();
      await leftAfter(() => pressed("Help"));
      expect(bench.element.querySelector("[role=dialog]"), "the help").toBeNull();
      await leftAfter(() => {
        pressed("The blueprint as text");
        bench.element.querySelector<HTMLTextAreaElement>("textarea")!.value += "\nmore = nights";
      });
      expect(bench.element.querySelector("textarea")?.value.endsWith("more = nights"), "the text, as it was typed").toBe(true);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} keeps what was typed into the text when it is put away without applying it — by Escape, by Close, by its button pressed again — says so, and shows it again; Throw away lets it go`, () => {
      const { bench } = onAPage(make);
      const area = () => bench.element.querySelector<HTMLTextAreaElement>(".wb-text textarea");
      const writeIt = () => bench.element.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]')!.click();
      const pressed = (name: string) => [...bench.element.querySelectorAll<HTMLButtonElement>(".wb-text button")].find((button) => button.textContent === name)!.click();
      const said = () => bench.element.querySelector(".wb-status, .lc-status")?.textContent;
      const typed = () => area()?.value.endsWith("more = nights");
      writeIt();
      area()!.value += "\nmore = nights";
      area()!.dispatchEvent(new Event("input"));
      area()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      expect([area(), said()], "Escape").toEqual([null, workbenchSaid.draftKept]);
      writeIt();
      expect(typed(), "shown again").toBe(true);
      pressed("Close");
      writeIt();
      writeIt();
      writeIt();
      expect(typed(), "after Close, and its button").toBe(true);
      pressed("Throw away");
      expect([typed(), said()], "thrown away").toEqual([false, expect.not.stringContaining(workbenchSaid.draftKept)]);
      pressed("Close");
      writeIt();
      expect(typed(), "gone").toBe(false);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} keeps what was typed into the text where the page keeps it: the page left by one of its links and come back to, the bench built again shows it again, and says so`, () => {
      const store = new Map<Example, { readonly typed: string; readonly over: string } | null>();
      const drafts: BenchSetting["drafts"] = { get: (one) => store.get(one) ?? null, set: (one, draft) => void store.set(one, draft) };
      const area = (bench: Bench) => bench.element.querySelector<HTMLTextAreaElement>(".wb-text textarea");
      const writeIt = (bench: Bench) => bench.element.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]')!.click();
      const left = onAPage(make, [NIGHTS], { drafts }).bench;
      writeIt(left);
      area(left)!.value += "\nmore = nights";
      area(left)!.dispatchEvent(new Event("input"));
      area(left)!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      left.stop();
      const back = onAPage(make, [NIGHTS], { drafts }).bench;
      expect(back.element.querySelector(".wb-status, .lc-status")?.textContent, "said").toBe(workbenchSaid.draftKept);
      writeIt(back);
      expect(area(back)?.value.endsWith("more = nights"), "shown again").toBe(true);
      back.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} applies nothing of the text while a line of it cannot be read, and keeps it open with what was typed, saying which line; mended, it is applied whole`, () => {
      const { bench } = onAPage(make);
      const area = () => bench.element.querySelector<HTMLTextAreaElement>(".wb-text textarea");
      const apply = () => [...bench.element.querySelectorAll<HTMLButtonElement>(".wb-text button")].find((button) => button.textContent === "Apply")!.click();
      const nodes = () => bench.element.querySelectorAll(".wb-node, .lc-module").length;
      const before = nodes();
      bench.element.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]')!.click();
      const text = area()!.value;
      area()!.value = `${text}\nmore = nights\nreadout "Oops`;
      area()!.dispatchEvent(new Event("input"));
      apply();
      expect([nodes(), area()?.value, bench.element.querySelector(".wb-problems li")?.textContent]).toEqual([before, `${text}\nmore = nights\nreadout "Oops`, workbenchSaid.notApplied(text.split("\n").length + 2)]);
      area()!.value = `${text}\nmore = nights`;
      area()!.dispatchEvent(new Event("input"));
      apply();
      expect([nodes(), area()]).toEqual([before + 1, null]);
      bench.stop();
    });

  /**
   * What Apply did: after a node was taken out, the canvas was laid out
   * again whole, every node somewhere else; and a line written above
   * another of its kind took that one's name, and with it where it stood,
   * its row at the display, its place among what is chosen.
   */
  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} keeps, once its text is applied, every node the text still names where it stood and called what it was: a line written above another of its kind, given no name, is a node of its own, and renames none; and so after a node was taken out`, () => {
      const PICTURES: Example = { title: "Pictures", slug: "pictures", about: "", text: 'n = nights\nbars "First" table: n\nbars "Second" table: n\nshow-table "Third" table: n' };
      const { bench } = onAPage(make, [PICTURES]);
      const nodes = () => [...bench.element.querySelectorAll<HTMLElement>(".wb-node[data-node], .lc-module[data-node]")];
      const standing = () => new Map(nodes().map((node) => [node.dataset["node"] ?? "", `${node.style.left} ${node.style.top}`]));
      const titled = (id: string) => nodes().find((node) => node.dataset["node"] === id)?.textContent;
      const applied = (rewritten: (lines: string[]) => string[]) => {
        bench.element.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]')!.click();
        const area = bench.element.querySelector<HTMLTextAreaElement>(".wb-text textarea")!;
        area.value = rewritten(area.value.split("\n")).join("\n");
        area.dispatchEvent(new Event("input"));
        [...bench.element.querySelectorAll<HTMLButtonElement>(".wb-text button")].find((button) => button.textContent === "Apply")!.click();
      };
      const before = standing();
      applied(([first = "", ...rest]) => [first, 'bars "Above" table: n', ...rest]);
      const after = standing();
      expect([...after.keys()].filter((id) => !before.has(id)).map(titled), "the node written anew").toEqual([expect.stringContaining("Above")]);
      expect(new Map([...after].filter(([id]) => before.has(id))), "every other, where it stood").toEqual(before);
      expect([titled("bars"), titled("bars-2")], "called what it was").toEqual([expect.stringContaining("First"), expect.stringContaining("Second")]);
      chooseNode(bench, "bars");
      bench.element.querySelector<HTMLElement>('.wb-node.selected, .lc-module[aria-pressed="true"]')?.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true, cancelable: true }));
      const left = standing();
      expect(left.has("bars"), "taken out").toBe(false);
      applied((lines) => lines.map((line) => line.replace('"Third"', '"Third, written again"')));
      expect([standing(), titled("show-table")], "after a node was taken out").toEqual([left, expect.stringContaining("Third, written again")]);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} opens its text at the line of the node chosen on it, and at the start where none is`, () => {
      const { bench } = onAPage(make);
      const opened = () => {
        bench.element.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]')!.click();
        const area = bench.element.querySelector<HTMLTextAreaElement>(".wb-text textarea")!;
        const at = [document.activeElement === area, area.value.slice(0, area.selectionStart).split("\n").length, area.selectionStart === area.selectionEnd];
        bench.element.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]')!.click();
        return at;
      };
      expect(opened(), "none chosen").toEqual([true, 1, true]);
      chooseNode(bench, "bars");
      expect(opened(), "the picture chosen").toEqual([true, 3, true]);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} opens one panel at a time over it — the examples, the text, the help — each put away by Escape in it, by its ✕, or by its button pressed again`, () => {
      const { bench } = onAPage(make, [NIGHTS, { title: "Bars", slug: "bars", about: "", text: "m = nights\nbars table: m" }]);
      const panels = () => [...bench.element.querySelectorAll("[role=dialog]")].map((panel) => panel.getAttribute("aria-label"));
      const pressed = (title: string) => bench.element.querySelector<HTMLButtonElement>(`button[title^="${title}"]`)!.click();
      // New, which is offered on the whole window, opens its panel wherever it is pressed.
      for (const title of ["Open another", "The blueprint as text", "Help", "New:"]) {
        pressed(title);
        expect(panels(), `${title}, open`).toHaveLength(1);
        pressed(title);
        expect(panels(), `${title}, pressed again`).toEqual([]);
        pressed(title);
        [...bench.element.querySelectorAll<HTMLButtonElement>("[role=dialog] button")].find((button) => button.classList.contains("wb-help-close") || button.textContent === "Close")?.click();
        expect(panels(), `${title}, closed by its ✕`).toEqual([]);
        pressed(title);
        bench.element.querySelector("[role=dialog] button")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        expect(panels(), `${title}, Escape in it`).toEqual([]);
      }
      pressed("Open another");
      pressed("Help");
      expect(panels(), "one in place of the other").toHaveLength(1);
      bench.stop();
    });

  /**
   * What the review of the panels found with a bare click, the press Safari
   * and a phone give a button, which leaves it no keyboard: the text opened
   * and Escape pressed in it left the keyboard on the page's body, where the
   * site's prompt takes a letter typed, at either bench; and so did the
   * other panels, and the menu of kinds.
   */
  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} gives the keyboard back to the button that opened a panel, or the menu of kinds, once Escape puts it away, though pressing the button gave it none, as Safari and a phone give none`, () => {
      const { bench } = onAPage(make, [NIGHTS, { title: "Bars", slug: "bars", about: "", text: "m = nights\nbars table: m" }]);
      const left: Record<string, string> = {};
      // The page is not moved to the button as it takes the keyboard: it was pressed where it stands.
      const moved: string[] = [];
      const focused = vi.spyOn(HTMLElement.prototype, "focus");
      for (const title of ["Open another", "New:", "The blueprint as text", "Help", "Add a"]) {
        (document.activeElement as HTMLElement | null)?.blur();
        const button = bench.element.querySelector<HTMLButtonElement>(`button[title^="${title}"]`)!;
        focused.mockClear();
        button.click();
        if (focused.mock.contexts.some((taker, at) => taker === button && JSON.stringify(focused.mock.calls[at]) !== JSON.stringify([{ preventScroll: true }]))) moved.push(title);
        (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        const now = document.activeElement;
        left[title] = now === button ? "the button" : now === document.body ? "the page's body" : (now?.className ?? "nowhere");
      }
      focused.mockRestore();
      expect(left).toEqual({ "Open another": "the button", "New:": "the button", "The blueprint as text": "the button", Help: "the button", "Add a": "the button" });
      expect(moved, "the page moved to the button").toEqual([]);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} says of Examples, by its title and by the name of its panel, that it opens the reader's own blueprints too, not only the page's`, () => {
      const { bench } = onAPage(make, [NIGHTS, { title: "Bars", slug: "bars", about: "", text: "m = nights\nbars table: m" }]);
      const examples = bench.element.querySelector<HTMLButtonElement>('button[title^="Open another"]')!;
      examples.click();
      expect([examples.title, bench.element.querySelector("[role=dialog]")?.getAttribute("aria-label")]).toEqual(["Open another blueprint here: one of the page's examples, or one of your own", "Blueprints to open here"]);
      bench.stop();
    });

  /** What David asked: a button in the full editor that begins a blueprint of the reader's own. */
  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} offers New only on the whole window: asked where the data comes from, it begins a blueprint of the reader's own from the source chosen, with a picture of it on the board, the source chosen so that what comes next is offered; Examples lists it among the reader's own, and Reset has nothing to go back to`, async () => {
      const kept: (readonly Yours[])[] = [];
      const { bench } = onAPage(make, [NIGHTS], { yours: { get: () => kept.at(-1) ?? [], set: (list) => void kept.push(list) } });
      bench.wake();
      await settle();
      const button = (title: string) => bench.element.querySelector<HTMLButtonElement>(`button[title^="${title}"]`);
      expect([button("New:")?.hidden, button("Open another")?.hidden ?? true], "in the page, with one blueprint to open").toEqual([true, true]);
      // The page's changed first, which is the reader's too, but not one they began.
      bench.ask("n = nights");
      expect(bench.element.querySelector<HTMLElement>(".wb-whose, .lc-whose")?.title).toBe(workbenchSaid.whose.yours.about);
      button("Full")?.click();
      expect([button("New:")?.hidden, button("New:")?.textContent?.trim()]).toEqual([false, "New"]);
      button("New:")?.click();
      const panel = bench.element.querySelector<HTMLElement>('[role=dialog][aria-label="Where does the data come from?"]');
      expect([...(panel?.querySelectorAll("li button strong") ?? [])].map((title) => title.textContent)).toEqual(["Your numbers", "Nights"]);
      [...panel!.querySelectorAll<HTMLButtonElement>("li button")].find((one) => one.querySelector("strong")?.textContent === "Nights")!.click();
      await settle();
      await settle();
      const whose = bench.element.querySelector<HTMLElement>(".wb-whose, .lc-whose");
      expect([...bench.element.querySelectorAll(".wb-board .bp-card figcaption")].map((caption) => caption.textContent), "a picture of it on the board").toEqual(["Bars"]);
      expect(bench.element.querySelectorAll('[aria-label="What could come next"] button').length, "what could come after the source").toBeGreaterThan(0);
      expect([bench.element.querySelector(".wb-about strong, .lc-title")?.textContent, whose?.textContent, whose?.title, button("Reset")?.disabled, document.title]).toEqual(["Nights 2", "yours", workbenchSaid.whose.begun.about, true, "Editing: Nights 2"]);
      expect([bench.element.querySelector("[role=dialog]"), kept.at(-1)?.map((one) => one.title)], "called as the source is, numbered after the page's of that name").toEqual([null, ["Nights 2"]]);
      expect(button("Open another")?.hidden, "two blueprints to open").toBe(false);
      button("Open another")?.click();
      expect([...bench.element.querySelectorAll(".wb-yours li strong")].map((title) => title.textContent)).toEqual(["Nights 2"]);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} brings the picture a blueprint of the reader's own begins with into view once it is drawn, on the whole window, where the board stands under the work, on a phone a screen and more below it; in the page, given the picture there, it scrolls nothing: the page is the reader's to scroll`, async () => {
      const kept = new Map<string, string>();
      let held: Yours[] = [];
      const more: Partial<BenchSetting> = {
        own: { get: (one) => kept.get(one.slug) ?? null, set: (one, text) => void (text === null ? kept.delete(one.slug) : kept.set(one.slug, text)) },
        yours: { get: () => held, set: (list) => void (held = [...list]) },
      };
      const brought: string[] = [];
      const was = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (this: Element) {
        if (this.matches(".bp-card")) brought.push(this.querySelector("figcaption")?.textContent ?? "");
      };
      try {
        const begun = (bench: Bench) => {
          bench.element.querySelector<HTMLButtonElement>('button[title^="New:"]')?.click();
          [...bench.element.querySelectorAll<HTMLButtonElement>(".wb-new li button")].find((one) => one.querySelector("strong")?.textContent === "Nights")!.click();
        };
        const { bench } = onAPage(make, [NIGHTS], more);
        bench.wake();
        bench.element.querySelector<HTMLButtonElement>('button[title^="Full"]')?.click();
        begun(bench);
        await settle();
        await settle();
        expect(brought, "on the whole window").toEqual(["Bars"]);
        // Begun again, and the page left before its source answered: loaded again, the blueprint is given its picture in the page.
        begun(bench);
        bench.stop();
        const again = onAPage(make, [NIGHTS], { ...more, start: { example: held.at(-1)! } }).bench;
        again.wake();
        await settle();
        await settle();
        expect([...again.element.querySelectorAll(".wb-board .bp-card figcaption")].map((caption) => caption.textContent), "given its picture in the page").toEqual(["Bars"]);
        expect(brought, "and nothing scrolled for it there").toEqual(["Bars"]);
        again.stop();
      } finally {
        Element.prototype.scrollIntoView = was;
      }
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} renames a blueprint of the reader's own among the Examples, the new name said over it and in the window's title at once, and throws it away once asked again, opening the page's first in its place, where it was the one open, and leaving open the one that was, where it was not`, async () => {
      const bars = { title: "Bars", slug: "bars", about: "", text: "m = nights\nbars table: m" };
      const { bench } = onAPage(make, [NIGHTS, bars]);
      bench.wake();
      const button = (title: string) => bench.element.querySelector<HTMLButtonElement>(`button[title^="${title}"]`);
      button("Full")?.click();
      button("New:")?.click();
      [...bench.element.querySelectorAll<HTMLButtonElement>(".wb-new li button")].find((one) => one.querySelector("strong")?.textContent === "Nights")!.click();
      await settle();
      button("Open another")?.click();
      bench.element.querySelector<HTMLButtonElement>(".wb-yours .wb-yours-rename")?.click();
      const field = bench.element.querySelector<HTMLInputElement>(".wb-yours input")!;
      field.value = "Torrid nights";
      field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      const title = () => bench.element.querySelector(".wb-about strong, .lc-title")?.textContent;
      expect([title(), document.title, bench.element.querySelector(".wb-yours strong")?.textContent]).toEqual(["Torrid nights", "Editing: Torrid nights", "Torrid nights"]);
      bench.element.querySelector<HTMLButtonElement>(".wb-yours .wb-throw")?.click();
      bench.element.querySelector<HTMLButtonElement>(".wb-yours .wb-throw-yes")?.click();
      await settle();
      expect([title(), document.title, bench.element.querySelector(".wb-status, .lc-status")?.textContent]).toEqual(["Nights", "Editing: Nights", workbenchSaid.yours.thrownAway("Torrid nights")]);
      button("Open another")?.click();
      expect([...bench.element.querySelectorAll(".wb-examples strong")].map((one) => one.textContent), "none of the reader's own").toEqual(["Nights", "Bars"]);
      button("New:")?.click();
      [...bench.element.querySelectorAll<HTMLButtonElement>(".wb-new li button")].find((one) => one.querySelector("strong")?.textContent === "Nights")!.click();
      await settle();
      bench.open(bars);
      button("Open another")?.click();
      bench.element.querySelector<HTMLButtonElement>(".wb-yours .wb-throw")?.click();
      bench.element.querySelector<HTMLButtonElement>(".wb-yours .wb-throw-yes")?.click();
      expect([title(), document.title], "one not open, thrown away").toEqual(["Bars", "Editing: Bars"]);
      bench.stop();
    });
});

/**
 * What David asked, proved as a reader would do it, on the site's own data
 * and in its own storage: on the whole window, New, a weather station's days
 * of a kind, a picture of them at once; the page loaded again, the blueprint
 * as it was left; renamed among the Examples, and still so after another
 * load; and thrown away, once asked again, leaving nothing in the browser.
 */
describe("a blueprint of the reader's own, begun at either bench on the site's data", () => {
  const ROOT = join(__dirname, "../../../..");
  const page = readFileSync(join(ROOT, "content/projects/blueprints.md"), "utf8");
  const SOURCE = /^```::blueprint\n([\s\S]*?)^```/m.exec(page)?.[1] ?? "";
  const kit = blueprintKitOf(allFeatures);
  const WHERE: Readonly<Record<string, () => { readonly flag: string; readonly make: BenchMaker } | undefined>> = { "the workbench": () => undefined, "the display": () => ({ flag: "lcars", make: (setting) => new LcarsConsole(setting) }) };
  let stops: (() => void)[] = [];

  beforeEach(() => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Element.prototype.scrollIntoView ??= () => {};
    vi.stubGlobal("fetch", async (path: string) => {
      try {
        const text = readFileSync(join(ROOT, "public", path), "utf8");
        return { ok: true, status: 200, text: async () => text };
      } catch {
        return { ok: false, status: 404, text: async () => "" };
      }
    });
  });
  afterEach(() => {
    for (const stop of stops.splice(0)) stop();
    document.body.replaceChildren();
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** The page of blueprints loaded, its place filled by the bench asked for, as the script fills it. */
  function loaded(another: () => { readonly flag: string; readonly make: BenchMaker } | undefined): HTMLElement {
    for (const stop of stops.splice(0)) stop();
    document.body.replaceChildren();
    const host = document.createElement("div");
    host.className = "app";
    host.dataset["app"] = "blueprint";
    host.dataset["source"] = SOURCE;
    document.body.append(host);
    stops.push(mountWorkbench(kit, () => false, another)(host));
    return host;
  }
  const press = (host: HTMLElement, title: string) => host.querySelector<HTMLButtonElement>(`button[title^="${title}"]`)!.click();
  const titleOf = (host: HTMLElement) => host.querySelector(".wb-about strong, .lc-title")?.textContent;
  /** The pictures of the board that are painted, each by its title. */
  const painted = (host: HTMLElement) => [...host.querySelectorAll(".wb-board .bp-card:not(.waiting) .bp-painting svg")].map((svg) => svg.closest(".bp-card")?.querySelector("figcaption")?.textContent);

  for (const [name, another] of Object.entries(WHERE))
    it(`at ${name}: begun from a weather station on the whole window, it shows a picture of it at once, is kept through a reload, renamed, and thrown away`, async () => {
      const first = loaded(another);
      press(first, "Full");
      press(first, "New:");
      [...first.querySelectorAll<HTMLButtonElement>(".wb-new li button")].find((button) => button.querySelector("strong")?.textContent === "Days of a kind")!.click();
      await until(() => painted(first).length > 0);
      expect([titleOf(first), painted(first), window.location.hash]).toEqual(["Days of a kind", ["Bars"], "#blueprint-1-yours-1"]);

      const again = loaded(another);
      await until(() => painted(again).length > 0);
      expect([titleOf(again), painted(again)], "after a reload").toEqual(["Days of a kind", ["Bars"]]);

      press(again, "Full");
      press(again, "Open another");
      again.querySelector<HTMLButtonElement>(".wb-yours .wb-yours-rename")!.click();
      const field = again.querySelector<HTMLInputElement>(".wb-yours input")!;
      field.value = "Torrid nights at home";
      field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      expect(titleOf(again)).toBe("Torrid nights at home");

      const third = loaded(another);
      await until(() => painted(third).length > 0);
      expect(titleOf(third), "renamed, after a reload").toBe("Torrid nights at home");
      press(third, "Full");
      press(third, "Open another");
      third.querySelector<HTMLButtonElement>(".wb-yours .wb-throw")!.click();
      third.querySelector<HTMLButtonElement>(".wb-yours .wb-throw-yes")!.click();
      const [theFirst] = examplesOf(SOURCE);
      expect([titleOf(third), window.location.hash], "the page's first in its place").toEqual([theFirst?.title, `#${theFirst?.slug}`]);
      expect(Object.keys(window.localStorage).filter((key) => key.includes("yours")), "nothing of it kept").toEqual([]);
      const fourth = loaded(another);
      press(fourth, "Full");
      press(fourth, "Open another");
      expect(fourth.querySelector(".wb-yours"), "nor listed after another load").toBeNull();
    });
});


/**
 * Pere's second task, from the study of the blueprints: a station chosen on
 * the board, the number it changed stood further down it, out of sight; and
 * on a phone nothing near the dials said what Undo had done. Each bench has
 * the board say under its dials what the last edit did, and take it back.
 */
describe("what the last edit did, said under the dials of either bench", () => {
  beforeEach(() => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Element.prototype.scrollIntoView ??= () => {};
  });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} says, right under the dial turned, what was done and the number it changed as it is now and as it was; and its Undo there takes it back, and says so`, async () => {
      const { bench } = onAPage(make, [MEAN]);
      bench.wake();
      await settle();
      const board = bench.element.querySelector(".wb-board");
      const said = () => board?.querySelector(".wb-report p")?.textContent;
      const back = () => board?.querySelector<HTMLButtonElement>(".wb-report button");
      expect([said(), back()?.hidden], "nothing done yet").toEqual(["", true]);
      turn(bench, "2002");
      await settle();
      expect([...(board?.children ?? [])].slice(0, 2).map((part) => part.classList[0])).toEqual(["wb-dials", "wb-report"]);
      expect(said()).toBe("From set to 2002. The mean: 16, was 14. Nights a year redrawn.");
      expect(board?.querySelector(".wb-report [aria-live='polite']")?.textContent, "heard").toBe("The mean: 16, was 14. Nights a year redrawn.");
      const marked = () => [...bench.element.querySelectorAll(".wb-node.changed, .lc-module.changed")].map((node) => node.getAttribute("data-node")).sort();
      expect(marked(), "every node whose answer it changed, the dial with them, and not the nights before it").toEqual(["bars", "from", "readout", "s", "some"]);
      expect([...(board?.querySelectorAll(".bp-card.changed") ?? [])].map((card) => card.getAttribute("data-key"))).toEqual(["card:readout", "card:bars"]);
      expect(board?.querySelector('.bp-card[data-key="card:readout"] .bp-was')?.textContent, "under the number").toBe("was 14");
      back()?.click();
      await settle();
      expect(said()).toBe("Undone: From set to 2002. The mean: 14, was 16. Nights a year redrawn.");
      expect([marked(), board?.querySelector('.bp-card[data-key="card:readout"] .bp-was')?.textContent], "what Undo changed back").toEqual([["bars", "from", "readout", "s", "some"], "was 16"]);
      expect(bench.element.querySelector<HTMLInputElement>(".wb-dial input, .wb-dial select")?.value, "the dial as it was").toBe("2000");
      expect(back()?.textContent).toBe("↷ Redo");
      back()?.click();
      await settle();
      expect(said()).toBe("Done again: From set to 2002. The mean: 16, was 14. Nights a year redrawn.");
      bench.element.querySelector<HTMLButtonElement>('button[title^="Help"]')!.click();
      const help = new Map([...bench.element.querySelectorAll("[role=dialog] li")].map((line) => [line.querySelector("strong")?.textContent, line.textContent?.slice((line.querySelector("strong")?.textContent?.length ?? 0) + 1)]));
      // The canvas says it in its first line, of a dial turned; the display in a line of its own.
      const underTheDials = help.get("Under the dials") ?? /Under the dials (.*)$/.exec(help.get("Turn a dial on the board") ?? "")?.[1];
      expect(underTheDials, "its help, with the bench's own words for its marks").toMatch(
        /^is what the last thing done did, until the next: each figure it changed, as it is now and as it was, then the pictures drawn again\. A (tag that says changed marks each node on the canvas|light marks each module) and each picture whose answer it changed, and a figure it changed says under it what it was\. ↶ Undo there takes it back, and Redo, there in its place, does it again\.$/,
      );
      bench.stop();
    });

  /**
   * On the whole window the board is a glimpse under the canvas, and the
   * line stood below the window, out of sight of the dial just turned, on a
   * phone at either bench: what the review of the line found.
   */
  for (const [name, make] of Object.entries(BENCHES))
    it(`${name}, on the whole window, brings the line into view once a dial turned there is let go of, and as what it changed comes to be said; not in the page, nor for Undo pressed above the canvas`, async () => {
      const brought: string[] = [];
      vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element, how) {
        if (this.matches(".wb-report")) brought.push(`${this.querySelector("p")?.textContent} ${JSON.stringify(how)}`);
      });
      const { bench } = onAPage(make, [MEAN]);
      bench.wake();
      await settle();
      turn(bench, "2001");
      await settle();
      expect(brought.splice(0), "in the page, where it stands right under the dial").toEqual([]);
      bench.element.querySelector<HTMLButtonElement>(".wb-full-button, .lc-key-full")?.click();
      turn(bench, "2002");
      await settle();
      expect(brought.splice(0)).toEqual(['From set to 2002. {"block":"nearest"}', 'From set to 2002. The mean: 16, was 15. Nights a year redrawn. {"block":"nearest"}']);
      [...bench.element.querySelectorAll<HTMLButtonElement>('button[title^="Undo"]')].find((button) => !button.closest(".wb-board"))?.click();
      await settle();
      expect(bench.element.querySelector(".wb-report p")?.textContent).toBe("Undone: From set to 2002. The mean: 15, was 16. Nights a year redrawn.");
      expect(brought.splice(0), "Undo, pressed above the canvas").toEqual([]);
      bench.stop();
    });
});

/**
 * A look open at what a node gives — beside the output pressed on the
 * canvas, under the module chosen at the display — follows the run while it
 * is open: a dial played, a file come, Undo pressed with the keyboard, show
 * what the node gives now, not what it gave when the look was opened.
 */
describe("a look open at what a node gives, at either bench", () => {
  beforeEach(() => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Element.prototype.scrollIntoView ??= () => {};
  });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} shows what the node gives now once a dial is turned, where the look stood`, async () => {
      const { bench } = onAPage(make, [MEAN]);
      bench.wake();
      await settle();
      bench.element.querySelector<HTMLElement>('.wb-node[data-node="some"] .wb-peek, .lc-module[data-node="some"]')?.click();
      const look = () => bench.element.querySelector(".wb-peek-panel .bp-peek-said, .lc-give .bp-peek-said");
      const opened = look();
      expect(opened?.textContent).toBe("a table: 5 rows · year, nights");
      turn(bench, "2002");
      await settle();
      expect([look()?.textContent, look()], "the same look").toEqual(["a table: 3 rows · year, nights", opened]);
      bench.stop();
    });
});

/**
 * The display given up for the canvas, as a reader in a trial of a bench
 * may ask (`BenchSetting.instead`): the canvas takes its place on the
 * blueprint it had open, as the reader left it there, and the display's
 * flag is switched off as the reader's own choice.
 */
describe("the display, given up for the canvas", () => {
  afterEach(() => {
    document.body.replaceChildren();
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
    vi.restoreAllMocks();
  });

  it("gives the place to the canvas on the blueprint it had open, as the reader left it there, its flag off as their own choice", async () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Element.prototype.scrollIntoView ??= () => {};
    const host = document.createElement("div");
    host.className = "app";
    host.dataset["app"] = "blueprint";
    host.dataset["source"] = `## Bars\nm = nights\nbars table: m\n\n## Nights\n${NIGHTS.text}`;
    document.body.append(host);
    let display: BenchSetting | undefined;
    const chosen: [string, boolean][] = [];
    const lcars = (setting: BenchSetting) => {
      display = setting;
      return new LcarsConsole(setting);
    };
    const stop = mountWorkbench(aKit, () => false, () => ({ flag: "lcars", make: lcars }), undefined, { choose: (flag, on) => chosen.push([flag, on]) })(host);
    await settle();
    host.querySelector<HTMLButtonElement>('button[title^="Open another"]')?.click();
    [...host.querySelectorAll<HTMLButtonElement>("[role=dialog] li button")].find((button) => button.querySelector("strong")?.textContent === "Nights")?.click();
    await settle();
    const dial = () => host.querySelector<HTMLSelectElement>(".wb-dial select");
    expect([host.querySelector(".lcars") !== null, dial()?.value], "Nights, at the display").toEqual([true, "X4"]);
    dial()!.value = "WU";
    dial()!.dispatchEvent(new Event("change", { bubbles: true }));
    display?.instead?.();
    await settle();
    expect([host.querySelector(".lcars"), host.querySelector(".workbench .wb-about strong")?.textContent, dial()?.value, chosen]).toEqual([null, "Nights", "WU", [["lcars", false]]]);
    stop();
  });
});
