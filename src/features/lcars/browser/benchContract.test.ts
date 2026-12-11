// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import type { Example } from "../../../platform/blueprint/examplesOf";
import { kitOf } from "../../../platform/blueprint/kitOf";
import type { NodeKind } from "../../../platform/blueprint/NodeKind";
import { Site } from "../../../platform/content/Site";
import { renderDocument } from "../../../platform/page/renderDocument";
import type { Bench, BenchMaker, BenchSetting } from "../../../platform/plugin/Bench";
import { mountTerminal } from "../../../platform/shell/browser/mountTerminal";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { Workbench } from "../../../platform/workbench/browser/Workbench";
import { workbenchSaid } from "../../../platform/workbench/workbenchSaid";
import { LcarsConsole } from "./LcarsConsole";

/**
 * A blueprint in a page opens at one of two benches — the frame's workbench,
 * or this display behind its flag — and whoever puts one there asks no more
 * of it than a bench. So what the page around it counts on has to hold of
 * both, and nothing joins them to say so: each is written apart, and each
 * has broken these promises in its own way. Here they are held of both,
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
/** The first dial of a bench's board turned to a value, as a hand does. */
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
      expect([card()?.className, card()?.querySelector(".bp-readout")], "the number kept, greyed").toEqual(["bp-card unpainted stale", number]);
      expect(card()?.querySelector(".bp-problem")?.textContent).toBe("Held back: Trend cannot run — a trend needs nights for at least two different years, and has only 2004 Find Trend");
      expect(bench.element.querySelector(".wb-board")?.textContent).not.toMatch(/fetching/i);
      card()?.querySelector<HTMLButtonElement>(".bp-problem button")?.click();
      expect(bench.element.querySelector('.wb-node.selected, .lc-module[aria-pressed="true"]')?.getAttribute("data-node"), "the step, chosen").toBe("fit");
      turn(bench, "2003");
      await settle();
      expect([card()?.className, card()?.querySelector(".bp-problem")?.textContent, card()?.querySelector(".bp-readout")], "worked out again, where it stood").toEqual(["bp-card", "", number]);
      bench.stop();
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} says on its board that a picture is fetching its data only while a file is on its way, over the last picture there was, which the file, once come, paints over where it stands`, async () => {
      const asked = new Map<string, (text: string) => void>();
      const files = new FilesInBrowser((path) => new Promise<string>((resolve) => asked.set(path, resolve)));
      const { bench } = onAPage(make, [FAR], { kit: kitOf([...aKit.kinds.values(), far], [...aKit.types.values()]), files });
      bench.wake();
      await settle();
      const card = () => bench.element.querySelector<HTMLElement>('.bp-card[data-key="card:readout"]');
      expect([card()?.className, card()?.querySelector(".bp-problem")?.textContent], "nothing yet to keep").toEqual(["bp-card waiting", "Fetching its data…"]);
      asked.get("/data/seven.txt")?.("7");
      await settle();
      const number = card()?.querySelector(".bp-readout");
      expect([card()?.className, number?.textContent]).toEqual(["bp-card", "7"]);
      turn(bench, "eight");
      await settle();
      expect([card()?.className, card()?.querySelector(".bp-problem")?.textContent, card()?.querySelector(".bp-readout")], "the last number kept while the next comes").toEqual(["bp-card waiting stale", "Fetching its data…", number]);
      asked.get("/data/eight.txt")?.("8");
      await settle();
      expect([card()?.className, card()?.querySelector(".bp-problem")?.textContent, card()?.querySelector(".bp-readout"), number?.textContent]).toEqual(["bp-card", "", number, "8"]);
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
      expect(undo.title).toBe("Undo: Nights a year: caption Made up: two more each year. (Ctrl+Z)");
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

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} keeps the keys pressed on it, answered or not, from the prompt that takes a letter typed anywhere`, () => {
      const { bench, prompt } = onAPage(make);
      const pressable = [bench.element, ...bench.element.querySelectorAll("button, [tabindex]")];
      expect(pressable.length).toBeGreaterThan(5);
      for (const where of pressable)
        for (const key of [" ", "a", "f", "x"]) {
          where.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
          expect(document.activeElement, `${JSON.stringify(key)} on ${where.className}`).not.toBe(prompt);
        }
    });

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} gives the keyboard back to the bench when what held it closes — the menu, the examples once one is chosen, the text, the help — so that it is never left nowhere, where the prompt takes what is typed`, () => {
      const { bench } = onAPage(make, [NIGHTS, { title: "Bars", slug: "bars", about: "", text: "m = nights\nbars table: m" }]);
      const onTheBench = () => bench.element.contains(document.activeElement);
      // As a browser presses a button, with a hand or with the keyboard: the button has the keyboard.
      const pressed = (selector: string) => {
        const button = bench.element.querySelector<HTMLButtonElement>(selector);
        if (!button) throw new Error(`no ${selector}`);
        button.focus();
        button.click();
      };
      const key = (name: string) => document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
      pressed('button[title^="Add a"]');
      expect(document.activeElement?.closest(".wb-menu"), "the menu, open").not.toBeNull();
      key("Escape");
      expect(onTheBench(), "after Escape in the menu").toBe(true);
      pressed('button[title^="Open another"]');
      (document.activeElement as HTMLButtonElement).click();
      expect(onTheBench(), "once an example is chosen").toBe(true);
      pressed('button[title^="The blueprint as text"]');
      key("Escape");
      expect(onTheBench(), "after Escape in the text").toBe(true);
      pressed('button[title^="Help"]');
      pressed("[role=dialog] .wb-help-close");
      expect(onTheBench(), "once the help is closed").toBe(true);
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
      expect(help.get("Undo, or Ctrl+Z,"), "its help").toMatch(/^takes back the last thing done, which it names, pointed at, and the line says once it has;/);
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

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} opens one panel at a time over it — the examples, the text, the help — each put away by Escape in it, by its ✕, or by its button pressed again`, () => {
      const { bench } = onAPage(make, [NIGHTS, { title: "Bars", slug: "bars", about: "", text: "m = nights\nbars table: m" }]);
      const panels = () => [...bench.element.querySelectorAll("[role=dialog]")].map((panel) => panel.getAttribute("aria-label"));
      const pressed = (title: string) => bench.element.querySelector<HTMLButtonElement>(`button[title^="${title}"]`)!.click();
      for (const title of ["Open another", "The blueprint as text", "Help"]) {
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

  for (const [name, make] of Object.entries(BENCHES))
    it(`${name} opens another blueprint, or one an agent wrote, with nothing of the last left over it: the last one's text, applied there, would write it back`, () => {
      const bars = { title: "Bars", slug: "bars", about: "", text: "m = nights\nbars table: m" };
      const { bench } = onAPage(make, [NIGHTS, bars]);
      const text = () => bench.element.querySelector(".wb-text");
      const writeIt = () => bench.element.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]')?.click();
      writeIt();
      expect(text(), "the text, open").not.toBeNull();
      bench.open(bars);
      expect(text(), "once another is opened").toBeNull();
      writeIt();
      expect(document.activeElement?.closest(".wb-text"), "the keyboard in the text").not.toBeNull();
      bench.ask("x = nights");
      expect(text(), "once an agent wrote one").toBeNull();
      expect(bench.element.contains(document.activeElement), "the keyboard, still on the bench").toBe(true);
    });
});
