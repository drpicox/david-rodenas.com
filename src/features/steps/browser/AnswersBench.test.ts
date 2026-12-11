// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { type Example, examplesOf } from "../../../platform/blueprint/text/examplesOf";
import type { BenchSetting } from "../../../platform/plugin/Bench";
import { blueprintKitOf } from "../../../platform/plugin/blueprintKitOf";
import { wordsOf } from "../../../platform/plugin/wordsOf";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { mountWorkbench } from "../../../platform/workbench/browser/mountWorkbench";
import { allFeatures } from "../../allFeatures";
import { AnswersBench } from "./AnswersBench";

// Not from import.meta.url: in a page made by jsdom, Vite makes new URL(…, import.meta.url) an address on the page, which node's files refuse.
const ROOT = join(__dirname, "../../../..");
const kit = blueprintKitOf(allFeatures);
/** The blueprints the page of blueprints writes, as a reader opens them. */
const PAGE = examplesOf(/^```::blueprint\n([\s\S]*?)^```/m.exec(readFileSync(join(ROOT, "content/projects/blueprints.md"), "utf8"))?.[1] ?? "");
const NIGHTS = "Nights that do not cool";
const SEASON = "One season, year by year";
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const made: AnswersBench[] = [];

/** Waited on until it holds: a file on its way arrives when it does. */
async function until(holds: () => boolean): Promise<void> {
  for (let tries = 0; tries < 400 && !holds(); tries += 1) await settle();
  if (!holds()) throw new Error("it never came to hold");
}

/** Some of the page's blueprints at the bench, on a page, run on the files the site serves: the first open. */
function opened(titles: string | readonly string[], more: Partial<BenchSetting> = {}): HTMLElement {
  const examples = [titles].flat().map((title) => {
    const example = PAGE.find((each) => each.title === title);
    if (!example) throw new Error(`the page of blueprints writes none called ${title}`);
    return example;
  });
  const bench = new AnswersBench({
    kit,
    files: new FilesInBrowser(async (path) => readFileSync(join(ROOT, "public", path), "utf8")),
    examples,
    own: { get: () => null, set: () => {} },
    linkTo: () => "",
    copy: async () => {},
    ...more,
  });
  document.body.replaceChildren(bench.element);
  bench.placed();
  bench.wake();
  made.push(bench);
  return bench.element;
}

/** A picture of the board, by its title. */
const card = (element: HTMLElement, title: string) => [...element.querySelectorAll<HTMLElement>(".wb-board .bp-card")].find((each) => each.querySelector("figcaption")?.textContent === title);
/** What the board says a number is. */
const figureOf = (element: HTMLElement, title: string) => card(element, title)?.querySelector(".bp-readout .value")?.textContent ?? "";
/** How is this made?, under a picture, pressed as a hand presses it. */
const how = (element: HTMLElement, title: string) => {
  const button = card(element, title)?.querySelector<HTMLButtonElement>(".wb-how[data-trace]");
  if (!button) throw new Error(`no way to how ${title} is made`);
  button.focus();
  button.click();
  return button;
};
/** The steps unfolded under a picture, by their nodes. */
const unfoldedUnder = (element: HTMLElement, title: string) => [...(card(element, title)?.querySelectorAll<HTMLElement>(".wb-unfolded .st-step") ?? [])].map((step) => step.dataset["node"]);
/** What a blank shows: the name of the choice made in its list, or what is written in its field. */
const shownIn = (blank: Element) => {
  const select = blank.querySelector("select");
  if (select) return select.selectedOptions[0]?.textContent ?? "";
  return blank.tagName === "LABEL" ? (blank.textContent ?? "") : (blank.querySelector("input")?.value ?? "");
};
/** Words as a reader reads them, and in each box what it shows: a part in brackets that stands back, said of nothing, is no part of what is read. */
const readOf = (node: Node): string => {
  if (node.nodeType === 3) return node.textContent ?? "";
  const element = node as Element;
  if (element.matches(".st-blank")) return shownIn(element);
  return element.matches(".st-unsaid") ? "" : [...element.childNodes].map(readOf).join("");
};
/** Each step unfolded as a reader reads it, its number first. */
const stepsRead = (element: HTMLElement) => [...element.querySelectorAll(".wb-unfolded .st-step")].map((step) => `${step.querySelector(".st-number")?.textContent} ${readOf(step.querySelector(".st-sentence") ?? document.createTextNode(""))}`);
const choose = (select: HTMLSelectElement | null, value: string) => {
  if (!select) throw new Error("no list to choose from");
  select.value = value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
};
/** Written into a field as a hand types, and, where it lets go, left. */
const typeInto = (field: HTMLInputElement | HTMLTextAreaElement | null, value: string, done = true) => {
  if (!field) throw new Error("no field to type in");
  field.focus();
  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  if (done) field.dispatchEvent(new Event("change", { bubbles: true }));
};
const escape = () => document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));

/**
 * Where the page is moved to, and where the keyboard is put, as the bench
 * asks, in order: each by what it is — a step by its node, a button by what
 * it is called, a picture by its place on the board — and how; the keyboard
 * put there as asked. jsdom lays nothing out, so where things end up is not
 * known here: what is asked, and when, is.
 */
function watchMoves(): { readonly scrolled: [string, unknown][]; readonly focused: [string, unknown][]; restore(): void } {
  const scrolled: [string, unknown][] = [];
  const focused: [string, unknown][] = [];
  const named = (element: Element) => element.getAttribute("data-node") ?? element.getAttribute("aria-label") ?? element.getAttribute("data-key") ?? element.className;
  const focusing = HTMLElement.prototype.focus;
  const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element, how) {
    scrolled.push([named(this), how]);
  });
  const focus = vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (this: HTMLElement, how) {
    focused.push([named(this), how]);
    focusing.call(this, how);
  });
  return {
    scrolled,
    focused,
    restore: () => {
      scroll.mockRestore();
      focus.mockRestore();
    },
  };
}

beforeEach(() => {
  // jsdom lays nothing out, so it has nowhere to scroll to.
  Element.prototype.scrollIntoView ??= () => {};
});

afterEach(() => {
  for (const bench of made.splice(0)) bench.stop();
  document.body.replaceChildren();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
});

/**
 * The second of the two ways to be tried of making the blueprints trivial
 * for anyone, as David asked: the answers first, and under each, at a
 * press, the few steps that make it. Said of whatever years the site holds,
 * so that a year that ends whole, or the year still running, changes no
 * claim: the figures are the data's, the words around them the bench's.
 */
describe("Nights that do not cool, its answers first", () => {
  it("leads with the board, its pictures in the order the page wrote them, under the bar, and draws no step until one is asked for", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    expect([...element.children].map((part) => part.className)).toEqual(["wb-bar", "wb-under-bar", "bp-about an-about", "st-status", "an-answers"]);
    expect(element.querySelector(".an-answers > .wb-board")).not.toBeNull();
    expect([...element.querySelectorAll(".wb-board .bp-card figcaption")].map((title) => title.textContent)).toEqual(["Days a year", "Each decade"]);
    expect(element.querySelector(".wb-board .wb-stood"), "no table of the reader's own: a filter's words and its column are the step's").toBeNull();
    expect(element.querySelectorAll(".st-step")).toHaveLength(0);
    const buttons = [...element.querySelectorAll(".bp-card .wb-how")];
    expect(buttons.map((button) => [button.textContent, button.getAttribute("aria-label"), button.getAttribute("aria-expanded")])).toEqual([
      ["How is this made?", "Days a year: how is this made?", "false"],
      ["How is this made?", "Each decade: how is this made?", "false"],
    ]);
  });

  it("unfolds under Each decade, at How is this made?, the three steps that make it, numbered as they make it, and takes the reader to the trend, which works it out; pressed again, folds them", async () => {
    const told: string[] = [];
    const element = opened(NIGHTS, { told: (what) => told.push(what) });
    await until(() => figureOf(element, "Each decade") !== "");
    const button = how(element, "Each decade");
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(unfoldedUnder(element, "Each decade")).toEqual(["days", "whole", "trend"]);
    expect(stepsRead(element)).toEqual(["1 Count the torrid nights each year at Badalona - Museu", "2 Keep the rows where whole equals yes", "3 Fit a straight line through days along year"]);
    expect(card(element, "Each decade")?.querySelector(".wb-unfolded .an-how-head")?.textContent).toBe("Made in 3 steps, in the order the data flows:");
    expect(card(element, "Each decade")?.querySelector(".wb-unfolded ol")?.getAttribute("aria-label")).toBe("The steps that make Each decade");
    const said = "Each decade is worked out in step 3.";
    expect([element.querySelector(".st-status")?.textContent, element.querySelector('.st-step[data-node="trend"] .st-told')?.textContent]).toEqual([said, said]);
    expect(document.activeElement?.getAttribute("data-node"), "the keyboard on the trend").toBe("trend");
    expect(element.querySelector(".st-step.st-landed")?.getAttribute("data-node")).toBe("trend");
    expect(element.querySelector('.st-step[data-node="trend"] .st-gave')?.textContent).toBe(`${figureOf(element, "Each decade")} days a decade, shown as Each decade.`);
    expect(told).toEqual(["traced"]);
    how(element, "Each decade");
    expect([element.querySelectorAll(".wb-unfolded").length, button.getAttribute("aria-expanded"), element.querySelector(".st-status")?.textContent, document.activeElement]).toEqual([0, "false", "", button]);
    expect(told, "folding is no answer asked how it is made").toEqual(["traced"]);
  });

  it("changes a step where it is unfolded: the station chosen in the first step is the dial on the board, and the answer over the steps moves", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    const before = figureOf(element, "Each decade");
    how(element, "Each decade");
    choose(element.querySelector<HTMLSelectElement>('.wb-unfolded .st-step[data-node="days"] .st-blank select[aria-label="Station"]'), "X4");
    expect(element.querySelector<HTMLSelectElement>('.wb-dial select[aria-label="Station"]')?.value).toBe("X4");
    await until(() => figureOf(element, "Each decade") !== before && figureOf(element, "Each decade") !== "");
    expect(stepsRead(element)[0]).toBe("1 Count the torrid nights each year at Barcelona - el Raval");
    expect(unfoldedUnder(element, "Each decade"), "still unfolded where it was").toEqual(["days", "whole", "trend"]);
  });

  it("unfolds one answer's steps at a time: Days a year's, four, the bars drawn in the last, in place of Each decade's", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    how(element, "Days a year");
    expect([unfoldedUnder(element, "Each decade"), unfoldedUnder(element, "Days a year")]).toEqual([[], ["days", "whole", "trend", "bars"]]);
    expect(element.querySelector(".st-status")?.textContent).toBe("Days a year is drawn in step 4.");
    expect(document.activeElement?.getAttribute("data-node")).toBe("bars");
    expect([...element.querySelectorAll(".wb-how")].map((button) => button.getAttribute("aria-expanded"))).toEqual(["true", "false"]);
  });

  it("names a step at Undo, Redo and the line under the dials as its steps name it: the trend by the figure it works out, in the sentence of the bars that draw its line, and taken out", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Days a year");
    const undo = () => element.querySelector<HTMLButtonElement>("button.st-key-undo");
    choose(element.querySelector<HTMLSelectElement>('.wb-unfolded .st-step[data-node="bars"] [data-blank="x"] select'), "days");
    const said = "Days a year: draw a bar for each days, with the fitted line from Each decade where they stand one days after another";
    expect([undo()?.title, element.querySelector(".wb-report-done")?.textContent]).toEqual([`Undo: ${said} (Ctrl+Z)`, `${said}.`]);
    undo()?.click();
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="trend"] .st-more')?.click();
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-out")?.click();
    await until(() => element.querySelector('.st-step[data-node="trend"]') === null);
    expect(undo()?.title).toBe("Undo: Each decade taken out (Ctrl+Z)");
    undo()?.click();
    expect(element.querySelector<HTMLButtonElement>("button.st-key-redo")?.title).toBe("Redo: Each decade taken out (Ctrl+Shift+Z)");
  });

  it("closes at Escape what is open under a step first, then folds the steps, the keyboard back on the button that unfolded them, and leaves the next Escape to the page", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    const button = how(element, "Each decade");
    element.querySelector<HTMLButtonElement>('.st-step[data-node="whole"] .st-more')?.click();
    expect(element.querySelector(".st-menu")).not.toBeNull();
    escape();
    expect([element.querySelector(".st-menu"), unfoldedUnder(element, "Each decade").length]).toEqual([null, 3]);
    escape();
    expect([unfoldedUnder(element, "Each decade").length, document.activeElement]).toEqual([0, button]);
    const last = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    button.dispatchEvent(last);
    expect(last.defaultPrevented, "nothing left to let go of").toBe(false);
  });

  it("closes the help at Escape, the key its own, and the steps unfolded under it left as they were", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    element.querySelector<HTMLButtonElement>(".st-key-help")?.click();
    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    (document.activeElement ?? element).dispatchEvent(escape);
    expect([element.querySelector(".wb-help"), escape.defaultPrevented, unfoldedUnder(element, "Each decade").length]).toEqual([null, true, 3]);
  });

  it("draws the board at once where the build wrote none, and keeps the one it wrote until the blueprint has run here", async () => {
    const bare = opened(NIGHTS);
    expect(bare.querySelectorAll(".wb-board .wb-dial").length, "the dials, before any run").toBe(2);
    const still = opened(NIGHTS, { stillBoard: '<figure class="bp-card"><figcaption>As the build drew it</figcaption></figure>' });
    const titles = () => [...still.querySelectorAll(".wb-board .bp-card figcaption")].map((title) => title.textContent);
    expect(titles()).toEqual(["As the build drew it"]);
    await until(() => figureOf(still, "Each decade") !== "");
    expect(titles()).toEqual(["Days a year", "Each decade"]);
  });

  it("keeps the reader's version as text that says nowhere a step stands: the canvas, asked for instead, lays it out", async () => {
    const kept: (string | null)[] = [];
    const element = opened(NIGHTS, { own: { get: () => null, set: (_, text) => void kept.push(text) } });
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    choose(element.querySelector<HTMLSelectElement>('.wb-unfolded .st-step[data-node="days"] .st-blank select[aria-label="Station"]'), "X4");
    const text = kept.filter((each) => each !== null).at(-1) ?? "";
    expect([text.includes('station = dial "Station" value: X4'), / @ -?\d+ -?\d+/.test(text)]).toEqual([true, false]);
  });

  it("brings the step that works the answer out into view no further than it has to, clear of the strip and the prompt, and puts the keyboard on it without scrolling again", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    const scrolled: [string | null, unknown][] = [];
    const focused: [string | null, unknown][] = [];
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element, how) {
      scrolled.push([this.getAttribute("data-node"), how]);
    });
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    focus.mockImplementation(function (this: HTMLElement, how) {
      focused.push([this.getAttribute("data-node"), how]);
    });
    try {
      how(element, "Each decade");
    } finally {
      scroll.mockRestore();
      focus.mockRestore();
    }
    expect([scrolled.at(-1), focused.at(-1)]).toEqual([["trend", { block: "nearest" }], ["trend", { preventScroll: true }]]);
  });

  it("names in its help the way to the canvas only where there is one", async () => {
    const helped = (more: Partial<BenchSetting>) => {
      const element = opened(NIGHTS, more);
      element.querySelector<HTMLButtonElement>(".st-key-help")?.click();
      return element.querySelector(".wb-help")?.textContent ?? "";
    };
    expect([helped({ instead: () => {} }).includes("Work on these steps as nodes"), helped({}).includes("Work on these steps as nodes")]).toEqual([true, false]);
  });

  it("leaves the steps unfolded, and the blueprints listed, as one of the reader's own not open is thrown away; folds them as the one open is, the page's first opening in its place", async () => {
    const mine = { title: "Torrid nights", slug: "yours-1", about: "", text: PAGE.find((each) => each.title === NIGHTS)?.text ?? "" };
    const listed = (element: HTMLElement) => [...element.querySelectorAll(".wb-under-bar .wb-yours strong")].map((one) => one.textContent);
    const throwAway = (element: HTMLElement) => {
      element.querySelector<HTMLButtonElement>(".wb-under-bar .wb-yours .wb-throw")?.click();
      element.querySelector<HTMLButtonElement>(".wb-under-bar .wb-yours .wb-throw-yes")?.click();
    };
    const element = opened(NIGHTS, { yours: { get: () => [mine], set: () => {} } });
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    element.querySelector<HTMLButtonElement>(".st-key-examples")?.click();
    expect(listed(element)).toEqual(["Torrid nights"]);
    throwAway(element);
    expect([unfoldedUnder(element, "Each decade").length, element.querySelector(".wb-under-bar .wb-examples, .wb-under-bar [role=dialog]") !== null]).toEqual([3, true]);
    const again = opened(NIGHTS, { yours: { get: () => [mine], set: () => {} } });
    made[1]?.open(mine);
    await until(() => figureOf(again, "Each decade") !== "");
    how(again, "Each decade");
    again.querySelector<HTMLButtonElement>(".st-key-examples")?.click();
    throwAway(again);
    expect([again.querySelector(".an-about strong")?.textContent, again.querySelectorAll(".wb-unfolded").length]).toEqual([NIGHTS, 0]);
  });

  it("finds from the board the step that holds a picture back: the picture's steps unfolded, the reader taken to that step and told it is why, counted as how an answer is made asked", async () => {
    const told: string[] = [];
    const element = opened(NIGHTS, { told: (what) => told.push(what) });
    await until(() => figureOf(element, "Each decade") !== "");
    // One year kept, a finished one, however many the site holds and whichever is still running: no line can be fitted through it.
    const text = PAGE.find((each) => each.title === NIGHTS)?.text.replace("column: whole is: equals value: yes", "column: year is: equals value: 2010") ?? "";
    made[0]?.ask(text);
    await until(() => element.querySelector('.bp-card .wb-held') !== null);
    told.splice(0);
    const held = card(element, "Each decade")?.querySelector<HTMLButtonElement>(".wb-held");
    held?.click();
    expect(unfoldedUnder(element, "Each decade")).toEqual(["days", "whole", "trend"]);
    expect([element.querySelector(".st-step.st-landed")?.getAttribute("data-node"), document.activeElement?.getAttribute("data-node")]).toEqual(["trend", "trend"]);
    expect(element.querySelector(".st-step.st-landed .st-told")?.textContent).toBe("Step 3 holds it back: what it says under it is why.");
    expect(told).toEqual(["traced"]);
  });
});

describe("a step put in under an answer: One season, year by year", () => {
  /** A step's button, by the step and what the button is. */
  const pressOn = (element: HTMLElement, node: string, what: string) => {
    const button = element.querySelector<HTMLButtonElement>(`.wb-unfolded .st-step[data-node="${node}"] ${what}`);
    if (!button) throw new Error(`no ${what} on ${node}`);
    button.focus();
    button.click();
  };
  const value = (element: HTMLElement, year: string) => [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-value")].find((button) => button.dataset["value"] === year);

  it("opens + Add a step here in place, under a step of the answer unfolded, asks which of the two steps that read the years a filter hands them on to, and puts it in, Each decade moving: the reader taken to it among the steps that make it, numbered there", async () => {
    const element = opened(SEASON);
    await until(() => figureOf(element, "Each decade") !== "");
    const before = figureOf(element, "Each decade");
    how(element, "Each decade");
    expect(unfoldedUnder(element, "Each decade")).toEqual(["months", "only", "whole", "years", "trend"]);
    pressOn(element, "years", ".st-add");
    const chooser = element.querySelector('.wb-unfolded .st-step[data-node="years"] .st-after .st-chooser');
    expect(chooser?.querySelector(".st-chooser-at")?.textContent).toMatch(/^After step 4, A year a row — \d+ years, 2007 to 20\d\d\.$/);
    expect(element.querySelector(".st-chooser-uses")?.textContent).toBe("Will use them: The season's mean night, year by year Each decade");
    expect([...element.querySelectorAll<HTMLInputElement>(".st-chooser-uses input")].map((box) => box.checked)).toEqual([true, true]);
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent === "Keep some years…")?.click();
    value(element, "2015")?.click();
    await until(() => ![before, ""].includes(figureOf(element, "Each decade")));
    const nodes = unfoldedUnder(element, "Each decade");
    const kept = nodes[4] ?? "";
    expect([nodes.length, nodes.slice(0, 4), nodes[5]]).toEqual([6, ["months", "only", "whole", "years"], "trend"]);
    expect(stepsRead(element)[4]).toBe("5 Keep the rows where year is at least 2015");
    expect(document.activeElement).toBe(element.querySelector(`.st-step[data-node="${kept}"]`));
    expect(element.querySelector(`.st-step[data-node="${kept}"] .st-applies`)?.textContent).toContain("The season's mean night, year by year");
  });

  it("unfolds, once a step is put in that the answer unfolded does not read, the first answer that does, in its place: the reader taken to the step there, the answer left as it was", async () => {
    const element = opened(SEASON);
    const picture = "The season's mean night, year by year";
    await until(() => figureOf(element, "Each decade") !== "");
    const before = figureOf(element, "Each decade");
    how(element, "Each decade");
    pressOn(element, "years", ".st-add");
    const decade = [...element.querySelectorAll<HTMLInputElement>(".st-chooser-uses input")].find((box) => box.closest("label")?.textContent?.trim() === "Each decade");
    decade?.click();
    expect(decade?.checked).toBe(false);
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent === "Keep some years…")?.click();
    value(element, "2015")?.click();
    await until(() => unfoldedUnder(element, picture).length > 0);
    const put = unfoldedUnder(element, picture).find((node) => !["months", "only", "whole", "years", "trend", "points", "line"].includes(node ?? ""));
    expect([unfoldedUnder(element, "Each decade"), figureOf(element, "Each decade")]).toEqual([[], before]);
    expect([card(element, picture)?.querySelector(".wb-how")?.getAttribute("aria-expanded"), card(element, "Each decade")?.querySelector(".wb-how")?.getAttribute("aria-expanded")]).toEqual(["true", "false"]);
    expect(document.activeElement).toBe(element.querySelector(`.wb-unfolded .st-step[data-node="${put}"]`));
    // Its value read once the blueprint has run with it, as its list of years is.
    await until(() => stepsRead(element).some((step) => step.endsWith(" Keep the rows where year is at least 2015")));
    expect(stepsRead(element)).toContain(`${unfoldedUnder(element, picture).indexOf(put) + 1} Keep the rows where year is at least 2015`);
  });

  it("marks, while a hand points at the season's dial on the board, the step unfolded that reads it, and at the answer, the step that works it out", async () => {
    const element = opened(SEASON);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    const pointed = () => [...element.querySelectorAll(".wb-unfolded .st-step.st-pointed")].map((step) => step.getAttribute("data-node"));
    element.querySelector('.wb-board .wb-dial[data-node="which"]')?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(pointed()).toEqual(["only"]);
    card(element, "Each decade")?.querySelector("figcaption")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(pointed()).toEqual(["trend"]);
    element.querySelector(".wb-board")?.dispatchEvent(new Event("pointerleave"));
    expect(pointed()).toEqual([]);
  });

  it("gives the keyboard back to the step when what can be put in closes at Escape, and counts words that find nothing once", async () => {
    const told: string[] = [];
    const element = opened(SEASON, { told: (what) => told.push(what) });
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    told.splice(0);
    pressOn(element, "years", ".st-add");
    const search = element.querySelector<HTMLInputElement>(".wb-menu input[type=search]");
    expect(document.activeElement).toBe(search);
    typeInto(search, "qqxzq", false);
    typeInto(search, "qqxzqq", false);
    expect(told).toEqual(["search-none"]);
    escape();
    expect([element.querySelector(".st-chooser"), document.activeElement]).toEqual([null, element.querySelector('.st-step[data-node="years"] .st-add')]);
    expect(unfoldedUnder(element, "Each decade"), "the steps still unfolded").toHaveLength(5);
  });
});

describe("a step put in that changes no answer: Nights that do not cool", () => {
  const QUIET = "Changes no answer: what it gives goes to no picture on the board.";
  /** + Add a step here, under a step unfolded, pressed as a hand presses it. */
  const addAfter = (element: HTMLElement, node: string) => {
    const button = element.querySelector<HTMLButtonElement>(`.wb-unfolded .st-step[data-node="${node}"] .st-add`);
    if (!button) throw new Error(`no + Add a step here under ${node}`);
    button.focus();
    button.click();
  };
  /** What can come after a step, by the words it begins with. */
  const offer = (element: HTMLElement, words: string) => {
    const button = [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((each) => each.textContent?.startsWith(words));
    if (!button) throw new Error(`nothing offered as ${words}`);
    return button;
  };
  const stepOf = (element: HTMLElement, node: string) => element.querySelector<HTMLElement>(`.wb-unfolded .st-step[data-node="${node}"]`);

  it("stands, a summary of the days put in after the first step of Each decade, under it, after the steps that make it, numbered with them, saying what it gave and that it changes no answer, the keyboard on it; under Days a year too, which stands on the days; and goes at Take it out", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    addAfter(element, "days");
    offer(element, "Summary of days").click();
    const nodes = unfoldedUnder(element, "Each decade");
    const put = nodes[3] ?? "";
    expect([nodes.length, nodes.slice(0, 3)]).toEqual([4, ["days", "whole", "trend"]]);
    const step = stepOf(element, put);
    expect([document.activeElement, step?.classList.contains("st-landed"), step?.querySelector(".st-number")?.textContent]).toEqual([step, true, "4"]);
    expect(card(element, "Each decade")?.querySelector(".an-how-head")?.textContent).toBe("Made in 3 steps, in the order the data flows, and one more that changes no answer:");
    await until(() => (step?.querySelector(".st-gave")?.textContent ?? "").startsWith("Mean "));
    expect([step?.classList.contains("st-quiet"), step?.querySelector(".st-quiet-said")?.textContent]).toEqual([true, QUIET]);
    how(element, "Days a year");
    expect(unfoldedUnder(element, "Days a year")).toEqual(["days", "whole", "trend", "bars", put]);
    stepOf(element, put)?.querySelector<HTMLButtonElement>(".st-more")?.click();
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-out")?.click();
    expect(unfoldedUnder(element, "Days a year")).toEqual(["days", "whole", "trend", "bars"]);
  });

  it("stands, a filter put in after the first step with neither of the two steps that read it ticked, under the answer it was put from, saying it changes no answer, and leaves the answer as it was", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    const before = figureOf(element, "Each decade");
    how(element, "Each decade");
    addAfter(element, "days");
    // Each unticked as a hand does, one after the other: the offers are drawn again as each is.
    const ticked = () => element.querySelector<HTMLInputElement>(".st-chooser-uses input:checked");
    for (let box = ticked(); box !== null; box = ticked()) box.click();
    offer(element, "Keep some years").click();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-value")].find((button) => button.dataset["value"] === "2015")?.click();
    const put = unfoldedUnder(element, "Each decade")[3] ?? "";
    const step = stepOf(element, put);
    expect([unfoldedUnder(element, "Each decade").slice(0, 3), document.activeElement]).toEqual([["days", "whole", "trend"], step]);
    await until(() => (step?.querySelector(".st-gave")?.textContent ?? "").startsWith("Keeps "));
    expect([step?.querySelector(".st-quiet-said")?.textContent, step?.querySelector<HTMLElement>(".st-applies")?.hidden, figureOf(element, "Each decade")]).toEqual([QUIET, true, before]);
  });
});

describe("the strip of the board's figures over the steps unfolded", () => {
  /** What a browser has to say where an element stands to the window, told here by the test: each watcher, and whether what it watches has gone out of view. */
  class Watcher {
    static readonly made: Watcher[] = [];
    private watched: Element[] = [];
    constructor(private readonly told: IntersectionObserverCallback) {
      Watcher.made.push(this);
    }
    observe(element: Element): void {
      this.watched.push(element);
    }
    unobserve(): void {}
    disconnect(): void {
      this.watched = [];
    }
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
    /** What it watches out of view, as a reader scrolls past it. */
    gone(): void {
      this.told(this.watched.map((target) => ({ target, isIntersecting: false }) as IntersectionObserverEntry), this as unknown as IntersectionObserver);
    }
  }
  const strips = (element: HTMLElement) => [...element.querySelectorAll<HTMLElement>(".wb-strip")];

  beforeEach(() => {
    Watcher.made.splice(0);
    vi.stubGlobal("IntersectionObserver", Watcher);
  });

  it("stands one strip over the steps unfolded, whichever answer's were unfolded before and scrolled past, saying the figure as it now is; and none once they are folded", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Days a year");
    Watcher.made.at(-1)?.gone();
    how(element, "Each decade");
    Watcher.made.at(-1)?.gone();
    expect(strips(element).map((strip) => [strip.hidden, strip.closest(".bp-card") === card(element, "Each decade")])).toEqual([[false, true]]);
    const before = figureOf(element, "Each decade");
    choose(element.querySelector<HTMLSelectElement>('.wb-unfolded .st-step[data-node="days"] .st-blank select[aria-label="Station"]'), "X4");
    await until(() => ![before, ""].includes(figureOf(element, "Each decade")));
    expect(strips(element).map((strip) => strip.textContent)).toEqual([`Each decade ${figureOf(element, "Each decade")} days a decade was ${before}`]);
    how(element, "Each decade");
    expect(strips(element)).toEqual([]);
  });

  it("stands one strip over the steps of the answer unfolded in place of another, a step put in that the other does not read", async () => {
    const element = opened(SEASON);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    Watcher.made.at(-1)?.gone();
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="years"] .st-add')?.click();
    [...element.querySelectorAll<HTMLInputElement>(".st-chooser-uses input")].find((box) => box.closest("label")?.textContent?.trim() === "Each decade")?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent === "Keep some years…")?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-value")].find((button) => button.dataset["value"] === "2015")?.click();
    await until(() => unfoldedUnder(element, "The season's mean night, year by year").length > 0);
    expect(strips(element).map((strip) => strip.closest(".bp-card") === card(element, "The season's mean night, year by year"))).toEqual([true]);
  });
});

describe("where the reader is taken, kept in view", () => {
  it("brings a step put in that draws a new picture into view again once the run has drawn the picture over it, the keyboard still on it", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="days"] .st-add')?.click();
    const moves = watchMoves();
    /** The picture put in: the one the page did not write. */
    const fresh = () => [...element.querySelectorAll<HTMLElement>(".wb-board .bp-card")].find((each) => !["card:bars", "card:readout"].includes(each.dataset["key"] ?? ""));
    let put = "";
    try {
      [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent?.startsWith("Draw a bar for each"))?.click();
      put = fresh()?.dataset["key"]?.slice("card:".length) ?? "";
      expect([put, fresh()?.querySelector("svg") ?? null, moves.scrolled.at(-1)], "brought into view as it is put in, before its picture is drawn").toEqual([expect.stringMatching(/^bars/), null, [put, { block: "nearest" }]]);
      moves.scrolled.splice(0);
      await until(() => fresh()?.querySelector("svg") !== null && fresh()?.querySelector("svg") !== undefined);
      await settle();
    } finally {
      moves.restore();
    }
    expect([moves.scrolled, document.activeElement?.getAttribute("data-node")]).toEqual([[[put, { block: "nearest" }]], put]);
  });

  it("brings a step put in into view again once the run has said what it gave, which makes it taller, though the answer it stands under was drawn already", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="days"] .st-add')?.click();
    const moves = watchMoves();
    const gave = () => element.querySelector(".wb-unfolded .st-step.st-quiet .st-gave")?.textContent ?? "";
    let put = "";
    try {
      [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent?.startsWith("Summary of days"))?.click();
      put = element.querySelector<HTMLElement>(".wb-unfolded .st-step.st-quiet")?.dataset["node"] ?? "";
      expect([put, gave(), moves.scrolled.at(-1)], "brought into view as it is put in, before it has said what it gave").toEqual([expect.stringMatching(/^summary/), "", [put, { block: "nearest" }]]);
      moves.scrolled.splice(0);
      await until(() => gave() !== "");
      await settle();
    } finally {
      moves.restore();
    }
    expect([gave().startsWith("Mean "), moves.scrolled, document.activeElement?.getAttribute("data-node")]).toEqual([true, [[put, { block: "nearest" }]], put]);
  });

  it("waits, to bring the step put in into view again, for its picture, where the data it is drawn from is still on its way after the run that put it in", async () => {
    let come = () => {};
    const coming = new Promise<void>((resolve) => {
      come = resolve;
    });
    const files = new FilesInBrowser(async (path) => {
      if (path.includes("X4")) await coming;
      return readFileSync(join(ROOT, "public", path), "utf8");
    });
    const element = opened(NIGHTS, { files });
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    choose(element.querySelector<HTMLSelectElement>('.wb-unfolded .st-step[data-node="days"] .st-blank select[aria-label="Station"]'), "X4");
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="days"] .st-add')?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent?.startsWith("Draw a bar for each"))?.click();
    const fresh = () => [...element.querySelectorAll<HTMLElement>(".wb-board .bp-card")].find((each) => !["card:bars", "card:readout"].includes(each.dataset["key"] ?? ""));
    const put = fresh()?.dataset["key"]?.slice("card:".length) ?? "";
    const moves = watchMoves();
    try {
      for (let runs = 0; runs < 5; runs += 1) await settle();
      expect([moves.scrolled, fresh()?.querySelector("svg") ?? null], "nothing while the picture's data is on its way").toEqual([[], null]);
      come();
      await until(() => fresh()?.querySelector("svg") !== null && fresh()?.querySelector("svg") !== undefined);
      await settle();
    } finally {
      moves.restore();
    }
    expect([moves.scrolled, document.activeElement?.getAttribute("data-node")]).toEqual([[[put, { block: "nearest" }]], put]);
  });

  it("waits, to bring the step put in into view again, for what it gave, where the data it is worked out from is still on its way, though the answer it stands under shows what it was", async () => {
    let come = () => {};
    const coming = new Promise<void>((resolve) => {
      come = resolve;
    });
    const files = new FilesInBrowser(async (path) => {
      if (path.includes("X4")) await coming;
      return readFileSync(join(ROOT, "public", path), "utf8");
    });
    const element = opened(NIGHTS, { files });
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    choose(element.querySelector<HTMLSelectElement>('.wb-unfolded .st-step[data-node="days"] .st-blank select[aria-label="Station"]'), "X4");
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="days"] .st-add')?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent?.startsWith("Summary of days"))?.click();
    const put = document.activeElement?.getAttribute("data-node") ?? "";
    const gave = () => element.querySelector(`.wb-unfolded .st-step[data-node="${put}"] .st-gave`)?.textContent ?? "";
    const moves = watchMoves();
    try {
      for (let runs = 0; runs < 5; runs += 1) await settle();
      expect([put, moves.scrolled, gave(), figureOf(element, "Each decade") !== ""], "nothing while the data is on its way, the answer showing what it was").toEqual([expect.stringMatching(/^summary/), [], "Waits for Days of a kind.", true]);
      come();
      await until(() => gave().startsWith("Mean "));
      await settle();
    } finally {
      moves.restore();
    }
    expect([moves.scrolled, document.activeElement?.getAttribute("data-node")]).toEqual([[[put, { block: "nearest" }]], put]);
  });

  it("leaves a reader who went elsewhere before the picture of the step they put in was drawn where they went", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="days"] .st-add')?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent?.startsWith("Draw a bar for each"))?.click();
    const fresh = () => [...element.querySelectorAll<HTMLElement>(".wb-board .bp-card")].find((each) => !["card:bars", "card:readout"].includes(each.dataset["key"] ?? ""));
    element.querySelector<HTMLElement>('.wb-unfolded .st-step[data-node="days"]')?.focus();
    const moves = watchMoves();
    try {
      await until(() => fresh()?.querySelector("svg") !== null && fresh()?.querySelector("svg") !== undefined);
      await settle();
    } finally {
      moves.restore();
    }
    expect([moves.scrolled, document.activeElement?.getAttribute("data-node")]).toEqual([[], "days"]);
  });

  it("leaves where a step it was taken to stands once it runs again, where it was taken there held back by a step before it, which it said", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    const text = PAGE.find((each) => each.title === NIGHTS)?.text ?? "";
    made[0]?.ask(text.replace("column: whole is:", "column: nowhere is:"));
    await until(() => card(element, "Each decade")?.querySelector(".wb-held") !== null);
    how(element, "Each decade");
    const said = () => element.querySelector('.wb-unfolded .st-step[data-node="trend"] .st-gave')?.textContent ?? "";
    expect([document.activeElement?.getAttribute("data-node"), said()]).toEqual(["trend", expect.stringContaining("Only the whole years")]);
    const moves = watchMoves();
    try {
      choose(element.querySelector<HTMLSelectElement>('.wb-unfolded .st-step[data-node="whole"] .st-blank select[aria-label="column"], .wb-unfolded .st-step[data-node="whole"] .st-blank select'), "whole");
      await until(() => figureOf(element, "Each decade") !== "");
      await settle();
    } finally {
      moves.restore();
    }
    expect([moves.scrolled, document.activeElement?.getAttribute("data-node")]).toEqual([[], "trend"]);
  });

  it("leaves where a step it was taken to stands once the blueprint runs again, where no picture was to be drawn over it", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    const moves = watchMoves();
    try {
      const before = figureOf(element, "Each decade");
      choose(element.querySelector<HTMLSelectElement>('.wb-unfolded .st-step[data-node="days"] .st-blank select[aria-label="Station"]'), "X4");
      await until(() => ![before, ""].includes(figureOf(element, "Each decade")));
      await settle();
    } finally {
      moves.restore();
    }
    expect([moves.scrolled, document.activeElement?.getAttribute("data-node")]).toEqual([[], "trend"]);
  });

  it("brings the answer whose steps Escape folds back into view, from among them, and puts the keyboard on its button without moving the page again", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    const moves = watchMoves();
    try {
      escape();
    } finally {
      moves.restore();
    }
    expect([moves.scrolled, moves.focused.at(-1), unfoldedUnder(element, "Each decade")]).toEqual([[["card:readout", { block: "nearest" }]], ["Each decade: how is this made?", { preventScroll: true }], []]);
  });

  it("leaves the page where it is as the button that unfolded the steps folds them, the keyboard on it already", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    const moves = watchMoves();
    try {
      how(element, "Each decade");
    } finally {
      moves.restore();
    }
    expect([moves.scrolled, unfoldedUnder(element, "Each decade")]).toEqual([[], []]);
  });

  it("brings the first of the steps folded in the middle of a long chain into view as they are shown, no further than it has to, and puts the keyboard on it without moving the page again", async () => {
    const element = opened("Does the NO2 rise as the evening cools?");
    const title = "Colder nights, the season and the years out";
    await until(() => figureOf(element, title) !== "");
    how(element, title);
    const moves = watchMoves();
    try {
      element.querySelector<HTMLButtonElement>(".wb-unfolded .an-fold")?.click();
    } finally {
      moves.restore();
    }
    const fourth = [...element.querySelectorAll<HTMLElement>(".wb-unfolded .st-step")].find((step) => step.querySelector(".st-number")?.textContent === "4")?.dataset["node"];
    expect([moves.scrolled.at(-1), moves.focused.at(-1), document.activeElement?.getAttribute("data-node")]).toEqual([[fourth, { block: "nearest" }], [fourth, { preventScroll: true }], fourth]);
  });
});

describe("a long chain: Does the NO2 rise as the evening cools?", () => {
  it("folds the middle of a chain longer than seven steps, a press away, numbering the steps through it; shown, the keyboard on the first of them", async () => {
    const element = opened("Does the NO2 rise as the evening cools?");
    const title = "Colder nights, the season and the years out";
    await until(() => figureOf(element, title) !== "");
    how(element, title);
    const numbers = () => [...element.querySelectorAll(".wb-unfolded .st-step .st-number")].map((number) => number.textContent);
    expect(numbers()).toEqual(["1", "2", "3", "12", "13", "14"]);
    const fold = element.querySelector<HTMLButtonElement>(".wb-unfolded .an-fold");
    expect([fold?.textContent, fold?.title, fold?.closest("li")?.previousElementSibling?.querySelector(".st-number")?.textContent]).toEqual(["8 steps more, 4 to 11", "Show steps 4 to 11, between these", "3"]);
    fold?.click();
    expect(numbers()).toEqual(Array.from({ length: 14 }, (_, at) => String(at + 1)));
    expect([element.querySelector(".an-fold"), document.activeElement?.querySelector(".st-number")?.textContent]).toEqual([null, "4"]);
  });

  it("shows the chain whole once a step is put in where its middle is folded, the reader taken to it there", async () => {
    const element = opened("Does the NO2 rise as the evening cools?");
    const title = "Colder nights, the season and the years out";
    await until(() => figureOf(element, title) !== "");
    how(element, title);
    // Every step the page wrote, by the name it is written under: the one put in is none of them.
    const written = new Set([...(PAGE.find((each) => each.title === "Does the NO2 rise as the evening cools?")?.text ?? "").matchAll(/^([\w-]+) = /gm)].map((line) => line[1]));
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="late"] .st-add')?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent?.startsWith("Take the season out"))?.click();
    const numbers = [...element.querySelectorAll(".wb-unfolded .st-step .st-number")].map((number) => number.textContent);
    expect([numbers, element.querySelector(".wb-unfolded .an-fold")]).toEqual([Array.from({ length: 15 }, (_, at) => String(at + 1)), null]);
    const put = [...element.querySelectorAll<HTMLElement>(".wb-unfolded .st-step")].find((step) => !written.has(step.dataset["node"]));
    const number = Number(put?.querySelector(".st-number")?.textContent);
    expect([document.activeElement, put?.classList.contains("st-landed"), number > 3 && number < 13], "a step the folded middle holds").toEqual([put, true, true]);
  });
});

describe("what the bench keeps of what was unfolded, as the blueprint changes under it", () => {
  /** A key pressed on what is given, as a browser sends it. */
  const press = (on: Element | null, key: string, more: KeyboardEventInit = {}) => on?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...more }));

  it("shows the steps of the answer a step put in unfolds whole, where it stands in the middle they fold, the reader taken to it there", async () => {
    const element = opened("Does the NO2 rise as the evening cools?");
    await until(() => figureOf(element, "Colder nights, as measured") !== "");
    how(element, "Colder nights, as measured");
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="spanned"] .st-add')?.click();
    // Handed on only to what takes the season out, which the answer unfolded does not read: it unfolds the first answer that does.
    const other = () => [...element.querySelectorAll<HTMLInputElement>(".st-chooser-uses input:checked")].find((box) => box.closest("label")?.textContent?.trim() !== "Less each month's mean");
    for (let box = other(); box !== undefined; box = other()) box.click();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent?.startsWith("Keep some years"))?.click();
    element.querySelector<HTMLButtonElement>(".st-chooser button.st-value")?.click();
    const unfolded = element.querySelector(".wb-unfolded")?.closest(".bp-card")?.querySelector("figcaption")?.textContent;
    const numbers = [...element.querySelectorAll(".wb-unfolded .st-step .st-number")].map((number) => number.textContent);
    const put = document.activeElement?.closest<HTMLElement>(".wb-unfolded .st-step");
    expect([unfolded, numbers, element.querySelector(".wb-unfolded .an-fold"), put?.dataset["node"], put?.querySelector(".st-number")?.textContent]).toEqual(["Colder nights, the season and the years out", Array.from({ length: 15 }, (_, at) => String(at + 1)), null, expect.stringMatching(/^keep/), "12"]);
  });

  it("leaves the middle of the steps of the answer a step put in unfolds folded, where it stands after them", async () => {
    const element = opened("Does the NO2 rise as the evening cools?");
    await until(() => figureOf(element, "The evening's rise") !== "");
    how(element, "The evening's rise");
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="whole"] .st-add')?.click();
    // Handed on only to what adds the day's span, which the answer unfolded does not read: it unfolds the first answer that does.
    const other = () => [...element.querySelectorAll<HTMLInputElement>(".st-chooser-uses input:checked")].find((box) => box.closest("label")?.textContent?.trim() !== "The day's span, added");
    for (let box = other(); box !== undefined; box = other()) box.click();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent?.startsWith("Keep some years"))?.click();
    element.querySelector<HTMLButtonElement>(".st-chooser button.st-value")?.click();
    const unfolded = element.querySelector(".wb-unfolded")?.closest(".bp-card")?.querySelector("figcaption")?.textContent;
    const numbers = [...element.querySelectorAll(".wb-unfolded .st-step .st-number")].map((number) => number.textContent);
    const put = document.activeElement?.closest<HTMLElement>(".wb-unfolded .st-step");
    expect([unfolded, numbers, element.querySelector(".wb-unfolded .an-fold")?.textContent, put?.dataset["node"], put?.querySelector(".st-number")?.textContent]).toEqual(["Colder nights, as measured", ["1", "2", "3", "11", "12", "13"], "7 steps more, 4 to 10", expect.stringMatching(/^keep/), "11"]);
  });

  it("unfolds an answer taken away no longer: brought back by Undo, it stands folded, nothing said of its steps", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Days a year");
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="bars"] .st-more')?.click();
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-out")?.click();
    expect([card(element, "Days a year"), element.querySelectorAll(".wb-unfolded .st-step").length]).toEqual([undefined, 0]);
    press(element.querySelector(".an-answers"), "z", { ctrlKey: true });
    await until(() => card(element, "Days a year")?.querySelector("svg") !== null && card(element, "Days a year") !== undefined);
    expect([unfoldedUnder(element, "Days a year"), card(element, "Days a year")?.querySelector(".wb-how")?.getAttribute("aria-expanded"), element.querySelector(".wb-strip")]).toEqual([[], "false", null]);
  });

  it("puts the keyboard on the answers where what it was on goes, a step put in taken back by Ctrl+Z pressed on it, not on the page, whose prompt takes a letter typed", async () => {
    const element = opened(NIGHTS);
    await until(() => figureOf(element, "Each decade") !== "");
    how(element, "Each decade");
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="days"] .st-add')?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent?.startsWith("Keep some years"))?.click();
    element.querySelector<HTMLButtonElement>(".st-chooser button.st-value")?.click();
    const put = document.activeElement?.closest<HTMLElement>(".wb-unfolded .st-step");
    expect(put?.dataset["node"]).toMatch(/^keep/);
    press(put ?? null, "z", { ctrlKey: true });
    expect([put?.isConnected, unfoldedUnder(element, "Each decade"), document.activeElement === element.querySelector(".an-answers")]).toEqual([false, ["days", "whole", "trend"], true]);
  });

  it("marks no step of another blueprint opened for what a hand pointed at in the one before, which the hand never pointed at there", async () => {
    const element = opened([NIGHTS, SEASON]);
    await until(() => figureOf(element, "Each decade") !== "");
    card(element, "Each decade")?.querySelector(".wb-how")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    how(element, "Each decade");
    const pointed = () => [...element.querySelectorAll(".wb-unfolded .st-step.st-pointed")].map((step) => step.getAttribute("data-node"));
    expect(pointed(), "the step that works it out, which a hand at its way points at").toEqual(["trend"]);
    const season = PAGE.find((each) => each.title === SEASON);
    if (season) made[0]?.open(season);
    await until(() => figureOf(element, "Each decade") !== "" && element.querySelector(".an-about strong")?.textContent === SEASON);
    how(element, "Each decade");
    expect([unfoldedUnder(element, "Each decade").includes("trend"), pointed()]).toEqual([true, []]);
  });

  it("stands on the board no box for a table pasted into a step whose table comes over a wire instead", async () => {
    const element = opened("Your own");
    await until(() => element.querySelector(".bp-card svg") !== null);
    expect(element.querySelector(".wb-stood .an-table"), "the page's own, pasted").not.toBeNull();
    made[0]?.ask('## Yours\nwords = dial "Words" value: "year, value\\n2021, 3\\n2022, 5"\nmine = your-data text: words.value\nbars "Your picture" table: mine');
    await until(() => card(element, "Your picture")?.querySelector("svg") !== null && card(element, "Your picture") !== undefined);
    expect([element.querySelector(".wb-stood .an-table"), element.querySelector('.wb-dial[data-node="words"]') !== null]).toEqual([null, true]);
  });
});

describe("Your own", () => {
  it("stands the reader's table on the board where a dial would, saying its rows; pasted over, the picture is drawn again, and the step that reads it, unfolded, shows the same table", async () => {
    const told: string[] = [];
    const element = opened("Your own", { told: (what) => told.push(what) });
    const box = () => element.querySelector<HTMLTextAreaElement>(".wb-board > .wb-stood .an-table textarea");
    await until(() => element.querySelector(".bp-card svg") !== null);
    expect(element.querySelector(".wb-stood .wb-dial-name")?.textContent).toBe("Your numbers");
    expect([box()?.getAttribute("aria-label"), element.querySelector(".an-table-gave")?.textContent]).toEqual(["Your numbers", "5 years, 2021 to 2025."]);
    expect(element.querySelectorAll(".wb-unfolded"), "nothing opened by it").toHaveLength(0);
    const bars = () => element.querySelectorAll(".bp-card svg rect.bar, .bp-card svg [data-key^='bar:']").length;
    const before = bars();
    typeInto(box(), "year, value\n2001, 1\n2002, 2\n2003, 3");
    await until(() => element.querySelector(".an-table-gave")?.textContent === "3 years, 2001 to 2003.");
    expect(bars(), "a bar a row").not.toBe(before);
    expect(told).toContain("own");
    how(element, "Your picture");
    expect(element.querySelector<HTMLTextAreaElement>('.wb-unfolded .st-step[data-node="mine"] textarea')?.value, "one table in two places").toBe("year, value\n2001, 1\n2002, 2\n2003, 3");
    expect(element.querySelector(".wb-stood .an-table"), "still on the board").not.toBeNull();
  });
});

describe("the answers, asked to be the canvas instead", () => {
  const SOURCE = '## Nights\nplace = dial "Station" value: X4\nn = nights place: place\nbars "Nights a year" table: n';

  it("puts the canvas in its place, from under the steps unfolded, on the blueprint as they left it, the reader's own choice of the flag, switched off", async () => {
    const host = document.createElement("div");
    host.className = "app";
    host.dataset["app"] = "blueprint";
    host.dataset["source"] = SOURCE;
    document.body.append(host);
    const chosen: [string, boolean][] = [];
    const told: string[] = [];
    mountWorkbench(aKit, (flag) => flag === "answers", () => ({ flag: "answers", make: (setting) => new AnswersBench(setting) }), undefined, { choose: (flag, on) => chosen.push([flag, on]), told: (what) => told.push(what) })(host);
    await until(() => host.querySelector(".wb-how[data-trace]") !== null);
    host.querySelector<HTMLButtonElement>(".wb-how[data-trace]")?.click();
    choose(host.querySelector<HTMLSelectElement>('.wb-unfolded .st-step[data-node="n"] .st-blank select[aria-label="Station"]'), "WU");
    const these = host.querySelector<HTMLButtonElement>(".wb-unfolded button.an-these");
    expect([these?.textContent, these?.title]).toEqual(["Work on these steps as nodes", "The canvas in this place, on the blueprint as it now is: these steps and the rest as nodes and wires"]);
    these?.click();
    expect(host.querySelector(".an-bench")).toBeNull();
    expect(host.querySelector<HTMLSelectElement>('.workbench .wb-node[data-node="place"] select')?.value, "the station chosen under the answer").toBe("WU");
    expect(chosen).toEqual([["answers", false]]);
    expect(told).toContain("canvas");
  });

  it("offers no way to the canvas where whoever put it on the page gave none", async () => {
    const example: Example = { title: "Nights", slug: "nights", about: "", text: 'place = dial "Station" value: X4\nn = nights place: place\nbars "Nights a year" table: n' };
    const bench = new AnswersBench({ kit: aKit, files: new FilesInBrowser(async () => ""), examples: [example], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
    made.push(bench);
    document.body.replaceChildren(bench.element);
    bench.wake();
    await until(() => bench.element.querySelector(".wb-how[data-trace]") !== null);
    bench.element.querySelector<HTMLButtonElement>(".wb-how[data-trace]")?.click();
    expect([bench.element.querySelector(".wb-unfolded .st-step"), bench.element.querySelector("button.an-these, button.st-key-instead")]).toEqual([expect.anything(), null]);
  });
});

describe("the answers in the words a reader asked for", () => {
  const JARGON = /\b(?:un|re)?(?:nodes?|pins?|wir(?:e|es|ed|ing)|canvas(?:es)?|dials?|dialled|boards?|readouts?|outputs?|inputs?)\b/i;
  /** Everything an element says to a reader — its words, and what it is called where they are not seen — but what the blueprint open says of itself, which is the page's, as its text is. */
  const heard = (root: Element) =>
    [...[root, ...root.querySelectorAll("*")].flatMap((each) => ["title", "aria-label", "placeholder"].map((name) => each.getAttribute(name) ?? "")), ...[...root.querySelectorAll("*:not(textarea, .an-about, .an-about *)")].flatMap((each) => [...each.childNodes].filter((child) => child.nodeType === 3).map((child) => child.textContent ?? ""))]
      .map((words) => words.trim())
      .filter(Boolean);

  it("says nothing with node, pin, wire, canvas, dial, board, readout, output or input in plain words: the bar, the board, the steps unfolded, what can come after one and what else can be done with it, the help and the text", async () => {
    const element = opened([NIGHTS, "Your own"], { words: wordsOf(allFeatures, (flag) => flag === "plain"), instead: () => {} });
    await until(() => figureOf(element, "Each decade") !== "");
    const said = new Set<string>();
    const listen = () => {
      for (const words of heard(element)) said.add(words);
    };
    listen();
    how(element, "Each decade");
    listen();
    choose(element.querySelector<HTMLSelectElement>('.wb-unfolded .st-step[data-node="days"] .st-blank select[aria-label="Station"]'), "X4");
    await until(() => element.querySelector(".wb-report-answers")?.textContent !== "" && (element.querySelector('.st-step[data-node="trend"] .st-gave')?.textContent ?? "").includes("shown as Each decade"));
    listen();
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="trend"] .st-add')?.click();
    listen();
    expect([...element.querySelectorAll(".st-chooser button.st-offer")].some((button) => button.textContent?.startsWith("Among the answers: over it all — "))).toBe(true);
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="days"] .st-add')?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent === "Keep some years…")?.click();
    const year = element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-value")[3];
    year?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    listen();
    year?.click();
    await until(() => element.querySelector(".st-applies:not([hidden]) .st-chip") !== null);
    listen();
    element.querySelector<HTMLButtonElement>('.wb-unfolded .st-step[data-node="whole"] .st-more')?.click();
    listen();
    for (const title of ["Help", "The blueprint as text"]) {
      element.querySelector<HTMLButtonElement>(`button[title^="${title}"]`)?.click();
      listen();
    }
    made[0]?.open(PAGE.find((each) => each.title === "Your own") ?? PAGE[0]!);
    await until(() => element.querySelector(".an-table-gave")?.textContent !== "");
    how(element, "Your picture");
    listen();
    expect([...said].filter((words) => JARGON.test(words))).toEqual([]);
    expect(said).toContain("Work on these steps as boxes");
    expect(said).toContain("Work on it as boxes and connections");
    expect([...said].some((words) => words.includes("among the answers"))).toBe(true);
  });
});
