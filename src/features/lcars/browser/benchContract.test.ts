// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import type { Example } from "../../../platform/blueprint/examplesOf";
import { Site } from "../../../platform/content/Site";
import { renderDocument } from "../../../platform/page/renderDocument";
import type { Bench, BenchMaker } from "../../../platform/plugin/Bench";
import { mountTerminal } from "../../../platform/shell/browser/mountTerminal";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { Workbench } from "../../../platform/workbench/browser/Workbench";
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
function onAPage(make: BenchMaker, examples: readonly Example[] = [NIGHTS]): { bench: Bench; prompt: HTMLInputElement } {
  const home = site.at("/");
  if (!home) throw new Error("no page at /");
  const html = renderDocument(site, home, { origin: "https://example.com" });
  document.replaceChild(document.adoptNode(new DOMParser().parseFromString(html, "text/html").documentElement), document.documentElement);
  mountTerminal(site, "/");
  const bench = make({ kit: aKit, files: new FilesInBrowser(async () => ""), examples, own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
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
      pressed('button[title^="How"]');
      pressed("[role=dialog] .wb-help-close");
      expect(onTheBench(), "once the help is closed").toBe(true);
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
