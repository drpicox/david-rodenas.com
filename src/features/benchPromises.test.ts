// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../platform/blueprint/aKit";
import type { Example } from "../platform/blueprint/text/examplesOf";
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

/** A part of a bench a promise is checked through, which a bench may not offer yet: the menu of what to add, opened by its button. */
type Part = "the menu";
/** What each part is pressed by. */
const PRESSED_BY: Readonly<Record<Part, string>> = { "the menu": 'button[title^="Add a"]' };

/**
 * The parts a bench does not offer yet, by the bench, each with why: every
 * other part of each promise is held of it, and every part of every promise
 * of every bench not named here, so that a bench that lacks one is held to
 * no less than the rest. Each is held to be lacking, too: a bench that
 * offers it once is held to the whole promise from then on, as this list
 * is told by the test that finds it.
 */
const LACKING: Readonly<Record<string, readonly Part[]>> = {
  // Its menu of what to add opens only under a step of an answer unfolded, which no promise here unfolds: AnswersBench.test.ts holds the keyboard given back to the bench from it, and words that find nothing counted once.
  "the bench of answers": ["the menu"],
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

/** Long enough for a run of the blueprint, which comes a moment after what asked for it. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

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

/**
 * The keyboard given back to the bench when what held it closes — the menu,
 * the examples once one is chosen, the text, the help — and never left
 * nowhere, where the prompt takes what is typed: each opened by its button
 * pressed as Chrome presses it, or the keyboard does, the button taking the
 * keyboard, and again as Safari and a phone press it, which give the button
 * none, the keyboard left where it was, which is nowhere. What a panel gives
 * back is what had the keyboard as it opened, and only the bench can make
 * that its own: the review of the bench of steps found the keyboard left on
 * the page's body by Escape in its text, opened so. Where it was left.
 */
function keyboardLeftNowhere(make: BenchMaker, lacking: readonly Part[] = []): string[] {
  const { bench } = onAPage(make, [NIGHTS, BARS]);
  const broken: string[] = [];
  for (const safari of [false, true]) {
    const way = safari ? ", its button pressed as Safari presses it" : "";
    const press = (selector: string) => {
      const button = bench.element.querySelector<HTMLButtonElement>(selector);
      if (!button) return void broken.push(`nothing to press at ${selector}`);
      if (!safari) return void pressed(bench, selector);
      (document.activeElement as HTMLElement | null)?.blur();
      // Taken by the bench, the keyboard is not to move the page to the button, which was pressed where it stands.
      const focused = vi.spyOn(HTMLElement.prototype, "focus");
      button.click();
      if (focused.mock.contexts.some((taker, at) => taker === button && JSON.stringify(focused.mock.calls[at]) !== JSON.stringify([{ preventScroll: true }]))) broken.push(`the page moved to ${selector} as it took the keyboard${way}`);
      focused.mockRestore();
    };
    const holding = (selector: string, what: string) => {
      if (!document.activeElement?.closest(selector)) broken.push(`${what}, not holding the keyboard${way}`);
    };
    const onTheBench = (after: string) => {
      if (!bench.element.contains(document.activeElement)) broken.push(`off the bench ${after}${way}`);
    };
    if (!lacking.includes("the menu")) {
      press(PRESSED_BY["the menu"]);
      holding(".wb-menu", "the menu");
      key("Escape");
      onTheBench("after Escape in the menu");
    }
    press('button[title^="Open another"]');
    holding("[role=dialog]", "the examples");
    (document.activeElement as HTMLElement | null)?.click();
    onTheBench("once an example is chosen");
    press('button[title^="The blueprint as text"]');
    holding(".wb-text", "the text");
    key("Escape");
    onTheBench("after Escape in the text");
    press('button[title^="Help"]');
    pressed(bench, "[role=dialog] .wb-help-close");
    onTheBench("once the help is closed");
  }
  bench.stop();
  return broken;
}

/**
 * A panel open over the bench — the help — put away as anything opened over
 * a page is: by a press anywhere else, on the page or on the bench, and by
 * Escape pressed where nothing else answers it, the site's prompt among those
 * places; and its button saying whether it is open, so that pressed again, a
 * press and its click, it puts it away and does not open it again. What was
 * left open.
 */
function leftOpen(make: BenchMaker): string[] {
  const { bench, prompt } = onAPage(make);
  const broken: string[] = [];
  const button = bench.element.querySelector<HTMLButtonElement>('button[title^="Help"]');
  if (!button) return ["no help to open"];
  const help = () => bench.element.querySelector("[role=dialog]");
  const press = (target: Element | null) => target?.dispatchEvent(new Event("pointerdown", { bubbles: true, cancelable: true }));
  const opened = (when: string) => {
    if (!help()) button.click();
    if (!help()) broken.push(`no help opened ${when}`);
    else if (button.getAttribute("aria-expanded") !== "true") broken.push(`its button not saying it is open ${when}`);
  };
  const gone = (after: string) => {
    if (help()) broken.push(`the help, still open after ${after}`);
    else if (button.getAttribute("aria-expanded") !== "false") broken.push(`its button still saying it is open after ${after}`);
  };
  opened("at first");
  press(document.querySelector("main h1"));
  gone("a press elsewhere on the page");
  opened("again");
  press(bench.element);
  gone("a press elsewhere on the bench");
  opened("once more");
  prompt.focus();
  prompt.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  gone("Escape pressed in the site's prompt");
  opened("before its button is pressed again");
  press(button);
  button.click();
  gone("its button pressed again");
  bench.stop();
  return broken;
}

/**
 * Another blueprint opened, or one an agent wrote, with nothing of the last
 * left over it — the last one's text, applied there, would write it back —
 * and the keyboard in that text not left nowhere as it goes. The text is
 * opened by a click that leaves the button without the keyboard, as Safari
 * and a phone press one: what had the keyboard before is then none of the
 * bench's, and only the bench can take it back. What was left.
 */
function leftOverTheNext(make: BenchMaker): string[] {
  const { bench } = onAPage(make, [NIGHTS, BARS]);
  const broken: string[] = [];
  const text = () => bench.element.querySelector(".wb-text");
  const writeIt = () => {
    const button = bench.element.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]');
    button?.click();
    if (!button) broken.push("nothing to press to write it");
  };
  const onTheBench = (after: string) => {
    if (!bench.element.contains(document.activeElement)) broken.push(`the keyboard off the bench, ${after}`);
  };
  writeIt();
  if (!text()) broken.push("no text opened");
  bench.open(BARS);
  if (text()) broken.push("the text of the last, once another was opened");
  onTheBench("once another was opened");
  writeIt();
  if (!document.activeElement?.closest(".wb-text")) broken.push("the keyboard not in the text opened");
  bench.ask("x = nights");
  if (text()) broken.push("the text of the last, once an agent wrote one");
  onTheBench("once an agent wrote one");
  bench.stop();
  return broken;
}

/**
 * What a reader does at it told once each time it is done, to be counted:
 * what only a bench knows — the text opened, a search of what to add that
 * found nothing, how an answer is worked out asked under it, and the step
 * that holds one back found from it, the whole window taken, where it
 * offers one — and what the blueprint open tells of every bench, reached
 * from it: a dial turned on the board, told as it is let go, and nothing
 * more once it has run; nothing of an agent's blueprint; another blueprint
 * opened from its examples, but not one of the reader's own begun, where it
 * offers New, nor the page's first, opened in the place of one of theirs
 * thrown away while it was open. What was told otherwise.
 */
async function toldOtherwise(make: BenchMaker, lacking: readonly Part[] = []): Promise<string[]> {
  const told: string[] = [];
  const { bench } = onAPage(make, [NIGHTS, BARS], { told: (what) => told.push(what) });
  bench.placed();
  bench.wake();
  await settle();
  const broken: string[] = [];
  const heard = (done: string, what: readonly string[]) => {
    const said = told.splice(0);
    if (JSON.stringify(said) !== JSON.stringify(what)) broken.push(`${done}: told ${JSON.stringify(said)}`);
  };
  heard("woken and run", []);
  pressed(bench, 'button[title^="The blueprint as text"]');
  heard("the text opened", ["text"]);
  pressed(bench, 'button[title^="The blueprint as text"]');
  heard("the text put away", []);
  if (!lacking.includes("the menu")) {
    pressed(bench, PRESSED_BY["the menu"]);
    const search = bench.element.querySelector<HTMLInputElement>(".wb-menu input[type=search]");
    for (const words of ["qqxzq", "qqxzqq"]) {
      if (search) search.value = words;
      search?.dispatchEvent(new Event("input", { bubbles: true }));
    }
    heard("words that find nothing to add typed, and more", ["search-none"]);
    key("Escape");
  }
  bench.element.querySelector<HTMLButtonElement>(".wb-how[data-trace]")?.click();
  heard("how an answer is worked out asked", ["traced"]);
  const dial = bench.element.querySelector<HTMLSelectElement>(".wb-dial select");
  if (dial) dial.value = "WU";
  dial?.dispatchEvent(new Event("input", { bubbles: true }));
  dial?.dispatchEvent(new Event("change", { bubbles: true }));
  await settle();
  heard("a dial turned on the board, and run", ["dial"]);
  // One year is no line to fit: the number after it is held back, and the board offers to find what holds it back.
  bench.ask('n = nights\nsome = keep table: n column: year is: at-least value: 2004\nfit = trend table: some y: nights\nreadout "Each decade" value: fit.per-ten');
  await settle();
  heard("an agent's blueprint written, and run", []);
  bench.element.querySelector<HTMLButtonElement>(".wb-board .wb-held")?.click();
  heard("the step that holds a picture back found from the board", ["traced"]);
  if (pressed(bench, 'button[title^="Full"]')) heard("the whole window taken", ["full"]);
  if (pressed(bench, 'button[title^="New:"]')) {
    [...bench.element.querySelectorAll<HTMLButtonElement>(".wb-new li button")].find((one) => one.querySelector("strong")?.textContent === "Nights")?.click();
    await settle();
    heard("one of the reader's own begun, and given its first picture", []);
    pressed(bench, 'button[title^="Open another"]');
    bench.element.querySelector<HTMLButtonElement>(".wb-yours .wb-throw")?.click();
    bench.element.querySelector<HTMLButtonElement>(".wb-yours .wb-throw-yes")?.click();
    await settle();
    heard("the one open thrown away, the page's first opened in its place", []);
  }
  pressed(bench, 'button[title^="Open another"]');
  [...bench.element.querySelectorAll<HTMLButtonElement>("[role=dialog] li button")].find((one) => one.querySelector("strong")?.textContent === "Bars")?.click();
  heard("another opened from its examples", ["example"]);
  bench.stop();
  return broken;
}

/** The canvas, broken by hand in one way: a bench as a reader would meet one written without that promise in mind. */
const canvasThat = (breaks: (bench: Bench) => Bench): BenchMaker => (setting) => breaks(new Workbench(setting));

/** What every bench promises the page; and benches that break it, each how, and what the check names of it. */
const PROMISES: readonly { readonly said: string; readonly broken: (make: BenchMaker, lacking?: readonly Part[]) => string[] | Promise<string[]>; readonly breakers: readonly { readonly as: string; readonly names: string; readonly make: BenchMaker }[] }[] = [
  {
    said: "keeps the keys pressed on it, answered or not, from the prompt that takes a letter typed anywhere",
    broken: keysReachingThePrompt,
    breakers: [
      {
        as: "a canvas not marked a bench, whose keys it leaves alone go on to the prompt",
        names: '"x" pressed on div.workbench reached the prompt',
        make: canvasThat((bench) => {
          delete bench.element.dataset["bench"];
          return bench;
        }),
      },
    ],
  },
  {
    said: "gives the keyboard back to the bench when what held it closes — the menu, the examples once one is chosen, the text, the help — so that it is never left nowhere, where the prompt takes what is typed, however its button was pressed",
    broken: keyboardLeftNowhere,
    breakers: [
      {
        as: "a canvas whose help takes the keyboard away with it as it closes",
        names: "off the bench once the help is closed",
        make: canvasThat((bench) => {
          bench.element.addEventListener("click", (event) => {
            if ((event.target as Element).closest(".wb-help-close")) (document.activeElement as HTMLElement | null)?.blur();
          });
          return bench;
        }),
      },
      {
        as: "a canvas whose button of the text, pressed, does not take the keyboard first, as the bench of steps did not",
        names: "off the bench after Escape in the text, its button pressed as Safari presses it",
        make: canvasThat((bench) => {
          const button = bench.element.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]');
          if (button) button.focus = () => {};
          return bench;
        }),
      },
      {
        as: "a canvas whose button of the help takes the keyboard first by moving the page to it",
        names: 'the page moved to button[title^="Help"] as it took the keyboard, its button pressed as Safari presses it',
        make: canvasThat((bench) => {
          const button = bench.element.querySelector<HTMLButtonElement>('button[title^="Help"]');
          // Its own focus, asked for without saying the page is to stay where it is.
          if (button) button.focus = () => HTMLElement.prototype.focus.call(button);
          return bench;
        }),
      },
    ],
  },
  {
    said: "opens another blueprint, or one an agent wrote, with nothing of the last left over it, and the keyboard that was in it on the bench: the last one's text, applied there, would write it back",
    broken: leftOverTheNext,
    breakers: [
      {
        as: "a canvas that opens the text again over whatever it opens next",
        names: "the text of the last, once another was opened",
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
      {
        // As a bench would that put its text away and left the keyboard to whatever had it before the text opened, the button pressed given none, as Safari and a phone give a pressed button none: nothing of the bench's.
        as: "a canvas that takes the keyboard back neither itself nor to the button that opened the text, as an agent's blueprint puts its text away",
        names: "the keyboard off the bench, once an agent wrote one",
        make: canvasThat((bench) => {
          for (const taker of bench.element.querySelectorAll<HTMLElement>('.wb-canvas, button[title^="The blueprint as text"]')) taker.focus = () => {};
          return bench;
        }),
      },
    ],
  },
  {
    said: "puts away the panel open over it — the help — at a press anywhere else and at an Escape nothing else answers, and its button says whether it is open, so that pressed again it puts it away",
    broken: leftOpen,
    breakers: [
      {
        as: "a canvas whose help is a panel of its own, put away only by its ✕ or its button",
        names: "the help, still open after a press elsewhere on the page",
        make: canvasThat((bench) => {
          const button = bench.element.querySelector<HTMLButtonElement>('button[title^="Help"]');
          const own = button?.cloneNode(true) as HTMLButtonElement | undefined;
          own?.removeAttribute("aria-expanded");
          own?.addEventListener("click", () => {
            const open = bench.element.querySelector(".own-help");
            if (open) return open.remove();
            const close = document.createElement("button");
            close.className = "wb-help-close";
            const panel = document.createElement("div");
            panel.className = "own-help";
            panel.setAttribute("role", "dialog");
            panel.append(close);
            close.addEventListener("click", () => panel.remove());
            bench.element.append(panel);
          });
          if (own) button?.replaceWith(own);
          return bench;
        }),
      },
    ],
  },
  {
    said: "tells what a reader does at it, once each time it is done, to be counted",
    broken: toldOtherwise,
    breakers: [
      {
        as: "a canvas that tells the text opened again as it is put away",
        names: 'the text put away: told ["text"]',
        make: (setting) => {
          const bench = new Workbench(setting);
          bench.element.addEventListener("click", (event) => {
            if ((event.target as Element).closest('button[title^="The blueprint as text"]') && !bench.element.querySelector(".wb-text")) setting.told?.("text");
          });
          return bench;
        },
      },
    ],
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
      it(`${name} ${promise.said}`, async () => {
        expect(await promise.broken(make, LACKING[name])).toEqual([]);
      });

  for (const [name, parts] of Object.entries(LACKING))
    it(`${name} offers none of what it is held to lack, ${parts.join(", ")}: once it does, take it out of what it lacks, and the whole promise is held of it`, () => {
      expect(Object.keys(BENCHES)).toContain(name);
      const { bench } = onAPage(BENCHES[name] ?? ((setting) => new Workbench(setting)));
      expect(parts.filter((part) => bench.element.querySelector(PRESSED_BY[part]) !== null)).toEqual([]);
      bench.stop();
    });
});

describe("each promise every bench is held to", () => {
  for (const promise of PROMISES)
    for (const breaker of promise.breakers)
      it(`is told of a bench that breaks it: ${breaker.as}`, async () => {
        expect(await promise.broken(breaker.make)).toContain(breaker.names);
      });
});
