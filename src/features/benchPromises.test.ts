// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../platform/blueprint/aKit";
import type { Example } from "../platform/blueprint/examplesOf";
import { Site } from "../platform/content/Site";
import { renderDocument } from "../platform/page/renderDocument";
import type { Bench, BenchMaker, BenchSetting } from "../platform/plugin/Bench";
import { mountTerminal } from "../platform/shell/browser/mountTerminal";
import { FilesInBrowser } from "../platform/workbench/browser/FilesInBrowser";
import { Workbench } from "../platform/workbench/browser/Workbench";
import { allFeatures } from "./allFeatures";

/**
 * A blueprint in a page opens at a bench: the frame's own canvas, or another
 * a feature brings behind a flag, written apart from it, with its own idea
 * of what hands do. Whoever puts one on the page asks no more of it than a
 * bench, and the page around it counts on more than the type says: that the
 * keys pressed on it are its own, that the keyboard is never left nowhere,
 * that what was open over one blueprint is not left over the next. Each
 * promise is written once here, as a check that names what was broken, and
 * held of every bench the site has — the canvas, and each a feature in
 * allFeatures brings, so that one added is held to them as soon as it is
 * listed. And each check is shown a bench that breaks it, and names it: a
 * check that could not fail would hold nothing.
 */
const site = new Site([{ file: "index.md", markdown: "---\ntitle: Home\n---\n# Home\n\nHello." }]);
const NIGHTS: Example = { title: "Nights", slug: "nights", about: "", text: 'place = dial "Station" value: X4\nn = nights place: place\nbars "Nights a year" table: n' };
const BARS: Example = { title: "Bars", slug: "bars", about: "", text: "m = nights\nbars table: m" };

/** Every bench the site has, by what it is called: the canvas, and each a feature brings, by the flag that asks for it. */
const BENCHES: Readonly<Record<string, BenchMaker>> = {
  "the canvas": (setting) => new Workbench(setting),
  ...Object.fromEntries(allFeatures.flatMap((feature) => Object.entries(feature.benches ?? {})).map(([flag, make]) => [`the bench of ${flag}`, make])),
};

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

/** A button of the bench pressed as a browser presses it, with a hand or with the keyboard: the button has the keyboard. Says whether there was one. */
function pressed(bench: Bench, selector: string): boolean {
  const button = bench.element.querySelector<HTMLButtonElement>(selector);
  button?.focus();
  button?.click();
  return button !== null;
}

/** A key pressed wherever the keyboard is. */
const key = (name: string) => document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));

/** The keys pressed on a bench, answered or not, are its own: the site's prompt takes a letter typed anywhere else. What reached it instead. */
function keysReachingThePrompt(make: BenchMaker): string[] {
  const { bench, prompt } = onAPage(make);
  const pressable = [bench.element, ...bench.element.querySelectorAll("button, [tabindex]")];
  const broken = pressable.length > 5 ? [] : [`only ${pressable.length} things to press on it`];
  for (const where of pressable)
    for (const name of [" ", "a", "f", "x"]) {
      where.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
      if (document.activeElement !== prompt) continue;
      broken.push(`${JSON.stringify(name)} pressed on ${where.tagName.toLowerCase()}.${where.className} reached the prompt`);
      prompt.blur();
    }
  bench.stop();
  return broken;
}

/** The keyboard given back to the bench when what held it closes — the menu, the examples once one is chosen, the text, the help — and never left nowhere, where the prompt takes what is typed. Where it was left. */
function keyboardLeftNowhere(make: BenchMaker): string[] {
  const { bench } = onAPage(make, [NIGHTS, BARS]);
  const broken: string[] = [];
  const press = (selector: string) => {
    if (!pressed(bench, selector)) broken.push(`nothing to press at ${selector}`);
  };
  const holding = (selector: string, what: string) => {
    if (!document.activeElement?.closest(selector)) broken.push(`${what}, not holding the keyboard`);
  };
  const onTheBench = (after: string) => {
    if (!bench.element.contains(document.activeElement)) broken.push(`off the bench ${after}`);
  };
  press('button[title^="Add a"]');
  holding(".wb-menu", "the menu");
  key("Escape");
  onTheBench("after Escape in the menu");
  press('button[title^="Open another"]');
  holding("[role=dialog]", "the examples");
  (document.activeElement as HTMLElement | null)?.click();
  onTheBench("once an example is chosen");
  press('button[title^="The blueprint as text"]');
  holding(".wb-text", "the text");
  key("Escape");
  onTheBench("after Escape in the text");
  press('button[title^="Help"]');
  press("[role=dialog] .wb-help-close");
  onTheBench("once the help is closed");
  bench.stop();
  return broken;
}

/** Another blueprint opened, or one an agent wrote, with nothing of the last left over it: the last one's text, applied there, would write it back. What was left. */
function leftOverTheNext(make: BenchMaker): string[] {
  const { bench } = onAPage(make, [NIGHTS, BARS]);
  const broken: string[] = [];
  const text = () => bench.element.querySelector(".wb-text");
  const writeIt = () => pressed(bench, 'button[title^="The blueprint as text"]');
  writeIt();
  if (!text()) broken.push("no text opened");
  bench.open(BARS);
  if (text()) broken.push("the text of the last, once another was opened");
  writeIt();
  if (!document.activeElement?.closest(".wb-text")) broken.push("the keyboard not in the text opened");
  bench.ask("x = nights");
  if (text()) broken.push("the text of the last, once an agent wrote one");
  if (!bench.element.contains(document.activeElement)) broken.push("the keyboard off the bench, once an agent wrote one");
  bench.stop();
  return broken;
}

/** The canvas, broken by hand in one way: a bench as a reader would meet one written without that promise in mind. */
const canvasThat = (breaks: (bench: Bench) => Bench): BenchMaker => (setting) => breaks(new Workbench(setting));

/** What every bench promises the page; what its check names where it is broken; and a bench that breaks it, and how. */
const PROMISES: readonly { readonly said: string; readonly broken: (make: BenchMaker) => string[]; readonly names: string; readonly breaker: { readonly as: string; readonly make: BenchMaker } }[] = [
  {
    said: "keeps the keys pressed on it, answered or not, from the prompt that takes a letter typed anywhere",
    broken: keysReachingThePrompt,
    names: '"x" pressed on div.workbench reached the prompt',
    breaker: {
      as: "a canvas not marked a bench, whose keys it leaves alone go on to the prompt",
      make: canvasThat((bench) => {
        delete bench.element.dataset["bench"];
        return bench;
      }),
    },
  },
  {
    said: "gives the keyboard back to the bench when what held it closes — the menu, the examples once one is chosen, the text, the help — so that it is never left nowhere, where the prompt takes what is typed",
    broken: keyboardLeftNowhere,
    names: "off the bench once the help is closed",
    breaker: {
      as: "a canvas whose help takes the keyboard away with it as it closes",
      make: canvasThat((bench) => {
        bench.element.addEventListener("click", (event) => {
          if ((event.target as Element).closest(".wb-help-close")) (document.activeElement as HTMLElement | null)?.blur();
        });
        return bench;
      }),
    },
  },
  {
    said: "opens another blueprint, or one an agent wrote, with nothing of the last left over it: the last one's text, applied there, would write it back",
    broken: leftOverTheNext,
    names: "the text of the last, once another was opened",
    breaker: {
      as: "a canvas that opens the text again over whatever it opens next",
      make: canvasThat((bench) => ({
        element: bench.element,
        placed: () => bench.placed(),
        wake: () => bench.wake(),
        ask: (text) => bench.ask(text),
        stop: () => bench.stop(),
        open: (example) => {
          bench.open(example);
          bench.element.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]')?.click();
        },
      })),
    },
  },
];

beforeEach(() => {
  // jsdom lays nothing out, so it has nowhere to scroll to.
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  Element.prototype.scrollIntoView ??= () => {};
});

describe("what the page counts on of every bench the site has", () => {
  it("is held of the canvas and of every bench a feature brings", () => {
    expect(Object.keys(BENCHES)).toEqual(["the canvas", ...allFeatures.flatMap((feature) => Object.keys(feature.benches ?? {})).map((flag) => `the bench of ${flag}`)]);
    expect(Object.keys(BENCHES).length).toBeGreaterThan(1);
  });

  for (const [name, make] of Object.entries(BENCHES))
    for (const promise of PROMISES)
      it(`${name} ${promise.said}`, () => {
        expect(promise.broken(make)).toEqual([]);
      });
});

describe("each promise every bench is held to", () => {
  for (const promise of PROMISES)
    it(`is told of a bench that breaks it: ${promise.breaker.as}`, () => {
      expect(promise.broken(promise.breaker.make)).toContain(promise.names);
    });
});
