// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import type { Example } from "../../../platform/blueprint/examplesOf";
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

/** The page the build writes, its prompt wired as the composition root wires it, and a bench on it with the page's blueprints. */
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

describe("what the page counts on of a bench, whichever it is", () => {
  beforeEach(() => {
    // jsdom lays nothing out, so it has nowhere to scroll to.
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Element.prototype.scrollIntoView ??= () => {};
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
