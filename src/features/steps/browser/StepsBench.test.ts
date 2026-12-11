// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { coreTypes } from "../../../platform/blueprint/coreTypes";
import { type Example, examplesOf } from "../../../platform/blueprint/text/examplesOf";
import { kitOf } from "../../../platform/blueprint/kitOf";
import type { NodeKind } from "../../../platform/blueprint/NodeKind";
import type { BenchSetting } from "../../../platform/plugin/Bench";
import { blueprintKitOf } from "../../../platform/plugin/blueprintKitOf";
import { wordsOf } from "../../../platform/plugin/wordsOf";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { mountWorkbench } from "../../../platform/workbench/browser/mountWorkbench";
import { allFeatures } from "../../allFeatures";
import { StepsBench } from "./StepsBench";

// Not from import.meta.url: in a page made by jsdom, Vite makes new URL(…, import.meta.url) an address on the page, which node's files refuse.
const ROOT = join(__dirname, "../../../..");
const kit = blueprintKitOf(allFeatures);
/** The blueprints the page of blueprints writes, as a reader opens them. */
const PAGE = examplesOf(/^```::blueprint\n([\s\S]*?)^```/m.exec(readFileSync(join(ROOT, "content/projects/blueprints.md"), "utf8"))?.[1] ?? "");
const NIGHTS = "Nights that do not cool";
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const made: StepsBench[] = [];

/** Waited on until it holds: a file on its way arrives when it does. */
async function until(holds: () => boolean): Promise<void> {
  for (let tries = 0; tries < 400 && !holds(); tries += 1) await settle();
  if (!holds()) throw new Error("it never came to hold");
}

/** A blueprint of the made-up nights at the list, on a page, run; and what the list keeps of it, each time it is changed. */
function benchOf(text: string, more: Partial<BenchSetting> = {}): { readonly element: HTMLElement; readonly bench: StepsBench; readonly kept: (string | null)[] } {
  const kept: (string | null)[] = [];
  const bench = new StepsBench({
    kit: aKit,
    files: new FilesInBrowser(async () => ""),
    examples: [{ title: "Nights", slug: "nights", about: "Made up, for a test.", text }],
    own: { get: () => null, set: (_, written) => kept.push(written) },
    linkTo: (_, written) => `/projects/blueprints/?b=${encodeURIComponent(written)}`,
    copy: async () => {},
    ...more,
  });
  document.body.replaceChildren(bench.element);
  bench.placed();
  bench.wake();
  made.push(bench);
  return { element: bench.element, bench, kept };
}
/** Written into a field as a hand types, and, where it lets go, left. */
const typeInto = (field: HTMLInputElement | null, value: string, done = true) => {
  if (!field) throw new Error("no field to type in");
  field.focus();
  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  if (done) field.dispatchEvent(new Event("change", { bubbles: true }));
};

/** One of the page's blueprints at the list, on a page, run on the files the site serves. */
function opened(title: string, more: Partial<BenchSetting> = {}): HTMLElement {
  const example = PAGE.find((each) => each.title === title);
  if (!example) throw new Error(`the page of blueprints writes none called ${title}`);
  const bench = new StepsBench({
    kit,
    files: new FilesInBrowser(async (path) => readFileSync(join(ROOT, "public", path), "utf8")),
    examples: [example],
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

/** What a blank shows: the name of the choice made in its list, or what is written in its field; a box to tick, its words. */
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
/** Each step as a reader reads it: its words, and in each box what it shows. */
const stepsOf = (element: HTMLElement) => [...element.querySelectorAll(".st-step .st-sentence")].map(readOf);
/** A step as a reader reads it, by its node. */
const stepOf = (element: HTMLElement, node: string) => readOf(element.querySelector(`.st-step[data-node="${node}"] .st-sentence`) ?? document.createTextNode(""));
/** What a step says it gave, by its node. */
const gaveOf = (element: HTMLElement, node: string) => element.querySelector(`.st-step[data-node="${node}"] .st-gave`)?.textContent ?? "";
/** The box a blank of a step is written in, by the step and the blank. */
const boxOf = <T extends Element = HTMLElement>(element: HTMLElement, node: string, blank: string, what = "select, input") => element.querySelector<T>(`.st-step[data-node="${node}"] [data-blank="${blank}"] :is(${what})`);
/** Whether the part in brackets a box stands in stands back, said of nothing. */
const standsBack = (box: Element | null) => box?.closest(".st-run")?.classList.contains("st-unsaid");
/** A picture of the board, by its title. */
const card = (element: HTMLElement, title: string) => [...element.querySelectorAll<HTMLElement>(".wb-board .bp-card")].find((each) => each.querySelector("figcaption")?.textContent === title);
/** What the board says the nights grew by each decade. */
const decadeOf = (element: HTMLElement) => card(element, "Each decade")?.querySelector(".bp-readout .value")?.textContent ?? "";
/** The list a blank of a step is chosen from, by the step and what the list is called. */
const blankOf = (element: HTMLElement, node: string, label: string) => element.querySelector<HTMLSelectElement>(`.st-step[data-node="${node}"] .st-blank select[aria-label="${label}"]`);
/** A dial of the board, by its name. */
const dialOf = (element: HTMLElement, label: string) => element.querySelector<HTMLSelectElement>(`.wb-board .wb-dial select[aria-label="${label}"]`);
const choose = (select: HTMLSelectElement | null, value: string) => {
  if (!select) throw new Error("no list to choose from");
  select.value = value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
};
/** Whether the blueprint has run through: the board's answer there, each step saying what it gave, and the trend's own picture shown, not one it keeps while it waits. */
const ranWhole = (element: HTMLElement) =>
  decadeOf(element) !== "" &&
  [...element.querySelectorAll(".st-step .st-gave")].filter((gave) => gave.textContent !== "").length === 4 &&
  element.querySelector(".st-step .st-picture:not([hidden]):not(.st-stale) svg") !== null;

beforeEach(() => {
  // jsdom lays nothing out, so it has nowhere to scroll to.
  Element.prototype.scrollIntoView ??= () => {};
  // Time stands still for the list's budgets, what trying the offers and working out a value's answers may take before the rest is left: on a busy machine a first answer ran past its budget, and the next one hovered was never said. What a budget leaves is held where it is kept, each with a clock of its own.
  vi.spyOn(performance, "now").mockReturnValue(0);
});

afterEach(() => {
  for (const bench of made.splice(0)) bench.stop();
  document.body.replaceChildren();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/**
 * The fifth check of the going-over that is to make the blueprints trivial
 * for anyone: the list of steps, read. Said of whatever years the site
 * holds, so that a year that ends whole, or the year still running, which
 * some copies hold, changes no claim: the figures are the data's, the words
 * around them the list's.
 */
describe("Nights that do not cool, read as a list of steps beside its board", () => {
  it("is its four steps, in the order the data flows, each a sentence filled with what it holds, beside the board", async () => {
    const element = opened(NIGHTS);
    await until(() => ranWhole(element));
    expect(element.querySelector(".st-head")?.textContent).toBe("How it is made, in 4 steps");
    expect([...element.querySelectorAll(".st-step .st-number")].map((number) => number.textContent)).toEqual(["1", "2", "3", "4"]);
    expect(stepsOf(element)).toEqual([
      "Count the torrid nights each year at Badalona - Museu",
      "Keep the rows where whole equals yes",
      "Fit a straight line through days along year",
      "Draw a bar for each year, as tall as days, faint unless whole, with the fitted line from Each decade where they stand one year after another",
    ]);
    const gave = [...element.querySelectorAll(".st-step .st-gave")].map((line) => line.textContent);
    expect(gave[2]).toBe(`${decadeOf(element)} days a decade, shown as Each decade.`);
    expect(gave[0]).toMatch(/^\d+ years, \d{4} to \d{4}\.$/);
    expect(element.querySelector(".st-step[data-node='trend'] .st-picture svg"), "the trend's dots and its line, under it").not.toBeNull();
    const along = boxOf<HTMLSelectElement>(element, "trend", "x");
    expect([along?.selectedOptions[0]?.textContent, along?.options[0]?.textContent], "the column it settled on itself shown, and the way back to that").toEqual(["year", "auto: year"]);
    expect(element.querySelector(".st-main > .st-answers:first-child + .st-steps"), "the board, then the steps: met first by a keyboard and a voice, as by the eye where they stand one over the other").not.toBeNull();
  });

  /** What the review of Undo's sentences found: the list calls the trend Each decade wherever it names it, and Undo called it Trend, in the bars' sentence and taken out. */
  it("names a step at Undo, Redo and the line under the dials as the list names it: the trend by the figure it works out, in the sentence of the bars that draw its line, and taken out", async () => {
    const element = opened(NIGHTS);
    await until(() => ranWhole(element));
    const undo = () => element.querySelector<HTMLButtonElement>("button.st-key-undo");
    choose(boxOf<HTMLSelectElement>(element, "bars", "x", "select"), "days");
    const said = "Days a year: draw a bar for each days, with the fitted line from Each decade where they stand one days after another";
    expect([undo()?.title, element.querySelector(".wb-report-done")?.textContent]).toEqual([`Undo: ${said} (Ctrl+Z)`, `${said}.`]);
    undo()?.click();
    await until(() => ranWhole(element));
    element.querySelector<HTMLButtonElement>('.st-step[data-node="trend"] .st-more')?.click();
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-out")?.click();
    await until(() => element.querySelector('.st-step[data-node="trend"]') === null);
    expect(undo()?.title, "as the line says it was").toBe("Undo: Each decade taken out (Ctrl+Z)");
    undo()?.click();
    expect(element.querySelector<HTMLButtonElement>("button.st-key-redo")?.title).toBe("Redo: Each decade taken out (Ctrl+Shift+Z)");
  });

  it("writes a word a dial turns with the dial: chosen in the step, the dial on the board shows it, and turned on the board, the step does", async () => {
    const element = opened(NIGHTS);
    await until(() => ranWhole(element));
    choose(blankOf(element, "days", "Station"), "X4");
    expect(dialOf(element, "Station")?.value).toBe("X4");
    expect(stepsOf(element)[0]).toBe("Count the torrid nights each year at Barcelona - el Raval");
    choose(dialOf(element, "Station"), "WU");
    expect(blankOf(element, "days", "Station")?.value).toBe("WU");
    expect(stepsOf(element)[0]).toBe("Count the torrid nights each year at Badalona - Museu");
  });

  it("says under the dials what the change did — the station chosen, and the change each decade, as it is now and as it was — and takes it back from there", async () => {
    const element = opened(NIGHTS);
    await until(() => ranWhole(element));
    const before = decadeOf(element);
    choose(blankOf(element, "days", "Station"), "X4");
    await until(() => decadeOf(element) !== before && ranWhole(element));
    const after = decadeOf(element);
    expect(element.querySelector(".wb-report-done")?.textContent).toBe("Station set to Barcelona - el Raval.");
    expect(element.querySelector(".wb-report-answers")?.textContent).toContain(`Each decade: ${after} days a decade, was ${before}.`);
    const back = element.querySelector<HTMLButtonElement>(".wb-report-back");
    expect([back?.hidden, back?.textContent]).toEqual([false, "↶ Undo"]);
    back?.click();
    await until(() => decadeOf(element) === before);
    expect([blankOf(element, "days", "Station")?.value, dialOf(element, "Station")?.value]).toEqual(["WU", "WU"]);
  });

  it("asked how the change each decade is worked out, lights the steps it stands on, the bars standing back, and takes the reader to the trend; Show all brings every step back", async () => {
    const told: string[] = [];
    const element = opened(NIGHTS, { told: (what) => told.push(what) });
    await until(() => ranWhole(element));
    card(element, "Each decade")?.querySelector<HTMLButtonElement>(".wb-how[data-trace]")?.click();
    const marked = (name: string) => [...element.querySelectorAll(`.st-step.${name}`)].map((step) => step.getAttribute("data-node"));
    expect(marked("st-dim")).toEqual(["bars"]);
    expect(marked("st-landed")).toEqual(["trend"]);
    expect(document.activeElement?.getAttribute("data-node"), "the keyboard on the trend").toBe("trend");
    expect(element.querySelector(".st-chain")?.textContent).toBe("Each decade stands on the 3 steps lit; the rest stand back. Show all");
    const said = "Each decade is worked out in step 3, lit with the steps it stands on.";
    expect(element.querySelector(".st-status")?.textContent).toBe(said);
    const note = element.querySelector<HTMLElement>('.st-step[data-node="trend"] .st-told');
    expect([note?.hidden, note?.textContent], "said where the reader was taken too: on a phone the line over the board is a screen and more away").toEqual([false, said]);
    expect(element.querySelectorAll(".st-told:not([hidden])"), "at that step alone").toHaveLength(1);
    expect(told).toContain("traced");
    element.querySelector<HTMLButtonElement>(".st-chain .st-all")?.click();
    expect([marked("st-dim"), marked("st-landed"), element.querySelector<HTMLElement>(".st-chain")?.hidden, note?.hidden]).toEqual([[], [], true, true]);
    expect(element.querySelector(".st-status")?.textContent).toBe("");
    expect(element.contains(document.activeElement), "the keyboard still on the list").toBe(true);
  });

  it("lets Escape bring every step back, as it lets go of anything", async () => {
    const element = opened(NIGHTS);
    await until(() => ranWhole(element));
    card(element, "Days a year")?.querySelector<HTMLButtonElement>(".wb-how[data-trace]")?.click();
    expect(element.querySelector(".st-step.st-landed")?.getAttribute("data-node"), "a picture drawn by its own step").toBe("bars");
    expect(element.querySelector(".st-chain")?.textContent, "none to stand back").toBe("Days a year stands on every step. Show all");
    document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect(element.querySelectorAll(".st-step.st-dim, .st-step.st-landed")).toHaveLength(0);
  });

  it("lets go of one thing at each Escape, and leaves the next to the page once there is nothing left to let go of", async () => {
    const element = opened(NIGHTS);
    await until(() => ranWhole(element));
    card(element, "Each decade")?.querySelector<HTMLButtonElement>(".wb-how[data-trace]")?.click();
    const pressed: boolean[] = [];
    for (let presses = 0; presses < 4 && pressed.at(-1) !== false; presses += 1) {
      const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
      (element.contains(document.activeElement) ? document.activeElement : element)?.dispatchEvent(escape);
      pressed.push(escape.defaultPrevented);
    }
    expect([pressed.at(-1), pressed.slice(0, -1).every(Boolean), element.querySelectorAll(".st-step.st-dim, .st-step.st-landed").length]).toEqual([false, true, 0]);
  });

  it("names in its help the way to the canvas only where there is one", () => {
    const helped = (more: Partial<BenchSetting>) => {
      const { element } = benchOf("n = nights", more);
      element.querySelector<HTMLButtonElement>(".st-key-help")?.click();
      return element.querySelector(".wb-help")?.textContent ?? "";
    };
    expect([helped({ instead: () => {} }).includes("Work on it as nodes and wires"), helped({}).includes("Work on it as nodes and wires")]).toEqual([true, false]);
  });

  it("draws, unfolded, the blueprint as boxes and wires as it now is: the station chosen in a step is the one drawn", async () => {
    const element = opened(NIGHTS);
    await until(() => ranWhole(element));
    const map = element.querySelector<HTMLDetailsElement>("details.st-map");
    expect(map?.querySelector("summary")?.textContent).toBe("As nodes and wires");
    expect(map?.querySelector("svg"), "nothing drawn while it is folded").toBeNull();
    if (map) map.open = true;
    map?.dispatchEvent(new Event("toggle"));
    const drawing = () => map?.querySelector("svg.bp-diagram");
    expect([drawing()?.textContent?.includes("WU"), drawing()?.textContent?.includes("X4")]).toEqual([true, false]);
    expect(drawing()?.getAttribute("aria-label")).toBe("The blueprint as it now is: 7 nodes and 7 wires");
    const before = decadeOf(element);
    choose(blankOf(element, "days", "Station"), "X4");
    await until(() => decadeOf(element) !== before && ranWhole(element));
    expect([drawing()?.textContent?.includes("WU"), drawing()?.textContent?.includes("X4")], "the station the step chose, where the page's stood").toEqual([false, true]);
  });

  /** The words a reader who has never wired anything does not know, which plain words are for. */
  const JARGON = /\b(?:un|re)?(?:nodes?|pins?|wir(?:e|es|ed|ing)|canvas(?:es)?|dials?|dialled|boards?|readouts?|outputs?|inputs?)\b/i;
  /** Everything an element says to a reader — its words, and what it is called where they are not seen — but what the blueprint open says of itself, which is the page's, as its text is. */
  const heard = (root: Element) =>
    [...[root, ...root.querySelectorAll("*")].flatMap((each) => ["title", "aria-label", "placeholder"].map((name) => each.getAttribute(name) ?? "")), ...[...root.querySelectorAll("*:not(textarea, .st-about, .st-about *)")].flatMap((each) => [...each.childNodes].filter((child) => child.nodeType === 3).map((child) => child.textContent ?? ""))]
      .map((words) => words.trim())
      .filter(Boolean);

  it("says in the trend's list, while a station's data is on its way, the column it settled on, as it says it once the data is here", async () => {
    let arrive = () => {};
    const coming = new Promise<void>((resolve) => {
      arrive = resolve;
    });
    const element = opened(NIGHTS, {
      files: new FilesInBrowser(async (path) => {
        if (path.includes("X4")) await coming;
        return readFileSync(join(ROOT, "public", path), "utf8");
      }),
    });
    await until(() => ranWhole(element));
    const along = boxOf<HTMLSelectElement>(element, "trend", "x");
    expect([along?.value, along?.options[0]?.textContent]).toEqual(["year", "auto: year"]);
    choose(blankOf(element, "days", "Station"), "X4");
    await until(() => gaveOf(element, "trend") === "Waits for Days of a kind.");
    expect(boxOf<HTMLSelectElement>(element, "trend", "x")?.selectedOptions[0]?.textContent, "not auto, as though it had not chosen").toBe("auto: year");
    arrive();
    await until(() => ranWhole(element));
    expect(boxOf<HTMLSelectElement>(element, "trend", "x")?.value).toBe("year");
  });

  it("says what it says, and the board beside it, in the words a reader asked for: in plain words, never node, pin, wire, canvas, dial, board, readout, output or input", async () => {
    const element = opened(NIGHTS, { words: wordsOf(allFeatures, (flag) => flag === "plain"), instead: () => {} });
    await until(() => ranWhole(element));
    const said = new Set<string>();
    const listen = () => {
      for (const words of heard(element)) said.add(words);
    };
    listen();
    choose(blankOf(element, "days", "Station"), "X4");
    await until(() => element.querySelector(".wb-report-answers")?.textContent !== "" && ranWhole(element));
    listen();
    card(element, "Each decade")?.querySelector<HTMLButtonElement>(".wb-how[data-trace]")?.click();
    listen();
    const map = element.querySelector<HTMLDetailsElement>("details.st-map");
    if (map) map.open = true;
    map?.dispatchEvent(new Event("toggle"));
    listen();
    for (const title of ["Help", "The blueprint as text"]) {
      element.querySelector<HTMLButtonElement>(`button[title^="${title}"]`)?.click();
      listen();
    }
    // What can be put in after a step, and what else can be done with one, said in the same words: a figure shown among the answers, a value's answer, what a step applies to.
    element.querySelector<HTMLButtonElement>('.st-step[data-node="trend"] .st-add')?.click();
    listen();
    expect([...element.querySelectorAll(".st-chooser button.st-offer")].some((button) => button.textContent?.startsWith("Among the answers: over it all — "))).toBe(true);
    element.querySelector<HTMLButtonElement>('.st-step[data-node="days"] .st-add')?.click();
    typeInto(element.querySelector<HTMLInputElement>(".st-chooser input[type=search]"), "qqxzq", false);
    listen();
    typeInto(element.querySelector<HTMLInputElement>(".st-chooser input[type=search]"), "", false);
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent === "Keep some years…")?.click();
    const year = element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-value")[3];
    year?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    listen();
    expect(element.querySelector(".st-chooser-answer")?.textContent).toMatch(/^\d{4} → Each decade: /);
    year?.click();
    await until(() => element.querySelector(".st-applies:not([hidden]) .st-chip") !== null);
    listen();
    element.querySelector<HTMLButtonElement>('.st-step[data-node="whole"] .st-more')?.click();
    listen();
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-rename")?.click();
    listen();
    expect([...said].filter((words) => JARGON.test(words))).toEqual([]);
    expect(said).toContain("Work on it as boxes and connections");
    expect(said).toContain("As boxes and connections");
    const put = [...element.querySelectorAll<HTMLElement>(".st-step")].find((step) => !["days", "whole", "trend", "bars"].includes(step.dataset["node"] ?? ""));
    expect(put?.querySelector(".st-add")?.getAttribute("title"), "a step with no title of its own, nor a figure it works out, called by the plain title of its kind").toBe("Add a step here, after step 2: Keep some rows");
    expect(stepOf(element, "bars"), "a step another hands its line called as everywhere in the list: the trend by the figure it works out").toContain(", with the fitted line from Each decade");
  });
});

describe("a part of a step said only where what it names holds something", () => {
  it("keeps the box of words rubbed out where they were, the part standing back, the keyboard in it, so that they can be written again; and says nothing of them, rather than nothing written", async () => {
    const { element, kept } = benchOf('n = nights\nf = formula table: n name: twice formula: "nights * 2" unit: nights');
    await until(() => gaveOf(element, "f") !== "");
    const unit = boxOf<HTMLInputElement>(element, "f", "unit");
    expect([stepOf(element, "f"), standsBack(unit)]).toEqual(["Add a column called twice, worked out as nights * 2, in nights", false]);
    typeInto(unit, "");
    await settle();
    expect([boxOf(element, "f", "unit"), document.activeElement, standsBack(unit)], "the same box, the keyboard in it, standing back").toEqual([unit, unit, true]);
    expect(stepOf(element, "f")).toBe("Add a column called twice, worked out as nights * 2");
    expect(kept.at(-1), "no unit, rather than one of no letters").toBe('n = nights\nf = formula table: n name: twice formula: "nights * 2"');
    typeInto(unit, "°C");
    await settle();
    expect([stepOf(element, "f"), standsBack(unit)]).toEqual(["Add a column called twice, worked out as nights * 2, in °C", false]);
  });

  it("keeps a list a choice of nothing was made in, the part standing back, the nothing said as nothing rather than auto: bars faint unless no column", async () => {
    const { element } = benchOf("n = nights\nb = bars table: n x: year y: nights faded: year");
    await until(() => gaveOf(element, "b") !== "");
    const faded = boxOf<HTMLSelectElement>(element, "b", "faded");
    expect([stepOf(element, "b"), faded?.options[0]?.textContent, faded?.options[0]?.value]).toEqual(["Draw a bar for each year, as tall as nights, faint unless year", "", ""]);
    choose(faded, "");
    await settle();
    expect([boxOf(element, "b", "faded"), standsBack(faded), stepOf(element, "b")]).toEqual([faded, true, "Draw a bar for each year, as tall as nights"]);
    choose(faded, "year");
    await settle();
    expect([standsBack(faded), stepOf(element, "b")]).toEqual([false, "Draw a bar for each year, as tall as nights, faint unless year"]);
  });

  it("writes a yes or no as a box to tick with its words beside it, there ticked or not: a dot for each row, with the fitted line", async () => {
    const { element } = benchOf("n = nights\nd = scatter table: n x: year y: nights");
    await until(() => gaveOf(element, "d") !== "");
    expect(stepOf(element, "d")).toBe("Draw a dot for each row, nights against year, with the fitted line");
    const words = element.querySelector<HTMLElement>('.st-step[data-node="d"] label[data-blank="fit"] .st-flag-words');
    const box = boxOf<HTMLInputElement>(element, "d", "fit");
    words?.click();
    await settle();
    expect([boxOf(element, "d", "fit"), box?.checked, standsBack(box), stepOf(element, "d")], "unticked, still there, standing back").toEqual([box, false, true, "Draw a dot for each row, nights against year"]);
    expect(gaveOf(element, "d")).not.toMatch(/fitted|line/);
  });

  it("offers a filter's value as soon as its test asks for one, and none while it asks for none", async () => {
    const { element } = benchOf("n = nights\nk = keep table: n column: year is: has-a-value");
    await until(() => gaveOf(element, "k") !== "");
    expect([stepOf(element, "k"), boxOf(element, "k", "value")]).toEqual(["Keep the rows where year has a value", null]);
    choose(boxOf<HTMLSelectElement>(element, "k", "is"), "equals");
    await settle();
    const value = boxOf<HTMLSelectElement>(element, "k", "value");
    expect([value?.value, standsBack(value), gaveOf(element, "k")], "a value to choose, none chosen, every row kept").toEqual(["", true, "All 5 years, 2000 to 2004."]);
    choose(value, "2002");
    await settle();
    expect([stepOf(element, "k"), standsBack(value), gaveOf(element, "k")]).toEqual(["Keep the rows where year equals 2002", false, "Keeps 1 of 5 years, in 2002."]);
  });

  it("leaves a number a dial turns empty where a hand rubbed it out, as the dial's own value is: typed again, it is what was typed", async () => {
    const { element } = benchOf('from = dial "From" value: 2001\nn = nights from: from');
    await until(() => gaveOf(element, "n") !== "");
    const from = boxOf<HTMLInputElement>(element, "n", "from");
    expect(from?.value).toBe("2001");
    typeInto(from, "", false);
    await settle();
    expect(from?.value, "nothing under the caret, where the dial would say 0").toBe("");
    typeInto(from, "1999");
    await settle();
    expect([from?.value, stepOf(element, "n")]).toEqual(["1999", "Nights: from 1999, place Badalona"]);
  });
});

describe("the bar over the list", () => {
  it("offers Undo and Reset only once there is something to take back, Undo saying what, and says beside Reset whose the blueprint open is", async () => {
    const { element } = benchOf("n = nights place: WU");
    await until(() => gaveOf(element, "n") !== "");
    const [undo, reset] = [".st-key-undo", ".st-key-reset"].map((key) => element.querySelector<HTMLButtonElement>(key));
    const whose = element.querySelector(".wb-whose");
    expect([undo?.disabled, reset?.disabled, undo?.title, whose?.textContent]).toEqual([true, true, "Undo (Ctrl+Z)", "the page's own"]);
    choose(boxOf(element, "n", "place"), "X4");
    expect([undo?.disabled, reset?.disabled, undo?.title, whose?.textContent]).toEqual([false, false, "Undo: Nights: el Raval (Ctrl+Z)", "yours"]);
  });

  /** What the review of the blueprints' words found: what was done to the blueprint was said in the canvas's words, whatever bench opened it, wired from where plain words say connected to. */
  it("says what was done to the blueprint in the words it is told, as everything else it says: in plain words, a step a text puts in connected to another, at Undo and once undone", async () => {
    const { element } = benchOf("n = nights", { words: wordsOf(allFeatures, (flag) => flag === "plain") });
    await until(() => gaveOf(element, "n") !== "");
    element.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]')?.click();
    const area = element.querySelector<HTMLTextAreaElement>(".wb-text-area");
    if (!area) throw new Error("no text to write in");
    area.value = "n = nights\nb = bars table: n";
    area.dispatchEvent(new Event("input"));
    [...element.querySelectorAll<HTMLButtonElement>(".wb-text button")].find((button) => button.textContent === "Apply")?.click();
    const undo = element.querySelector<HTMLButtonElement>(".st-key-undo");
    await until(() => undo?.disabled === false);
    expect(undo?.title).toBe("Undo: Bar chart added, connected to Nights (Ctrl+Z)");
    undo?.click();
    await until(() => element.querySelector(".st-status")?.textContent !== "");
    expect(element.querySelector(".st-status")?.textContent).toBe("Undone: Bar chart added, connected to Nights. Redo does it again.");
  });

  it("says what the blueprint open is about, under its name", () => {
    const { element } = benchOf("n = nights");
    expect(element.querySelector(".st-about")?.textContent).toBe("Nights Made up, for a test.");
  });

  it("offers Examples where there is another blueprint to open, and not where there is none", () => {
    const one = benchOf("n = nights").element.querySelector<HTMLButtonElement>(".st-key-examples");
    expect(one?.hidden).toBe(true);
    const two = benchOf("n = nights", { examples: [{ title: "Nights", slug: "nights", about: "", text: "n = nights" }, { title: "More nights", slug: "more", about: "", text: "n = nights from: 2001" }] });
    expect(two.element.querySelector<HTMLButtonElement>(".st-key-examples")?.hidden).toBe(false);
  });

  it("offers a kind of step on trial only to a reader who has its trial on", async () => {
    const trial: NodeKind = { name: "trial-keep", title: "Keep, on trial", role: "step", shelf: "Test", summary: "every row kept, behind a trial", flag: "trial", inputs: [{ name: "table", label: "table", type: "table" }], outputs: [{ name: "table", label: "table", type: "table" }], run: (inputs) => ({ outputs: { table: inputs["table"] } }) };
    const offered = async (on: boolean) => {
      const { element, bench } = benchOf("n = nights", { kit: kitOf([...aKit.kinds.values(), trial], coreTypes), isOn: (flag) => on && flag === "trial" });
      await until(() => (element.querySelector('.st-step[data-node="n"] .st-gave')?.textContent ?? "") !== "");
      element.querySelector<HTMLButtonElement>('.st-step[data-node="n"] .st-add')?.click();
      const found = [...element.querySelectorAll(".st-chooser button.st-offer")].some((button) => button.textContent?.includes("on trial"));
      bench.stop();
      return found;
    };
    expect([await offered(true), await offered(false)]).toEqual([true, false]);
  });

  it("forgets the rows a step showed once another blueprint opens, though a step there is called the same", async () => {
    const examples = [
      { title: "Nights", slug: "nights", about: "", text: "n = nights" },
      { title: "More nights", slug: "more", about: "", text: "n = nights from: 2001" },
    ];
    const { element, bench } = benchOf("n = nights", { examples });
    await until(() => (element.querySelector('.st-step[data-node="n"] .st-gave')?.textContent ?? "") !== "");
    element.querySelector<HTMLButtonElement>('.st-step[data-node="n"] .st-more')?.click();
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-rows")?.click();
    expect(element.querySelector('.st-step[data-node="n"] .st-rows')).not.toBeNull();
    const [, more] = examples;
    if (!more) throw new Error("no second blueprint");
    bench.open(more);
    await until(() => element.querySelector('.st-step[data-node="n"] .st-gave')?.textContent?.includes("2001") === true);
    expect(element.querySelector('.st-step[data-node="n"] .st-rows')).toBeNull();
  });

  it("copies a link to the blueprint as it now is, and says so; where it cannot, says the link itself", async () => {
    const copied: string[] = [];
    const { element } = benchOf("n = nights", { copy: async (text) => void copied.push(text) });
    choose(boxOf(element, "n", "place"), "X4");
    element.querySelector<HTMLButtonElement>(".st-key-link")?.click();
    await until(() => copied.length > 0 && element.querySelector(".st-status")?.textContent !== "");
    expect(copied).toEqual([`/projects/blueprints/?b=${encodeURIComponent("n = nights place: X4")}`]);
    expect(element.querySelector(".st-status")?.textContent).toBe("A link to this blueprint, as it is now, is copied: whoever opens it sees it so.");
    const refused = benchOf("n = nights", { copy: async () => Promise.reject(new Error("no clipboard here")) });
    refused.element.querySelector<HTMLButtonElement>(".st-key-link")?.click();
    await until(() => refused.element.querySelector(".st-status")?.textContent !== "");
    expect(refused.element.querySelector(".st-status")?.textContent).toBe(`/projects/blueprints/?b=${encodeURIComponent("n = nights")}`);
  });

  it("keeps the keyboard on the list where what it was on goes: Undo, once there is nothing left to undo; a step an agent's blueprint has not", async () => {
    const { element, bench } = benchOf("n = nights\nk = keep table: n column: year is: at-least value: 2001");
    await until(() => gaveOf(element, "k") !== "");
    choose(boxOf(element, "n", "place"), "X4");
    const undo = element.querySelector<HTMLButtonElement>(".st-key-undo");
    undo?.focus();
    undo?.click();
    expect([undo?.disabled, document.activeElement?.className]).toEqual([true, "st-steps"]);
    boxOf(element, "k", "is")?.focus();
    bench.ask("n = nights");
    await settle();
    expect([element.querySelector('.st-step[data-node="k"]'), document.activeElement?.className]).toEqual([null, "st-steps"]);
  });
});

describe("what the board asks of the list", () => {
  /** A trend through a single year: no line, and the number that would show its change each decade held back by it. */
  const ONE_YEAR = 'n = nights\nsome = keep table: n column: year is: at-least value: 2004\nfit = trend table: some y: nights\ndecade = readout "Each decade" value: fit.per-ten';

  it("finds the step that holds a picture back: takes the reader to it, the keyboard on it, and says there and over the board that it holds it back", async () => {
    const { element } = benchOf(ONE_YEAR);
    await until(() => element.querySelector(".wb-board .wb-held") !== null);
    element.querySelector<HTMLButtonElement>(".wb-board .wb-held")?.click();
    const said = "Step 3 holds it back: what it says under it is why.";
    expect([element.querySelector(".st-step.st-landed")?.getAttribute("data-node"), document.activeElement?.getAttribute("data-node"), element.querySelector(".st-status")?.textContent]).toEqual(["fit", "fit", said]);
    expect(element.querySelector('.st-step[data-node="fit"] .st-told')?.textContent).toBe(said);
    expect(gaveOf(element, "fit")).toMatch(/^A trend needs nights for at least two different years/);
  });

  it("marks, while a hand points at a dial on the board, the steps that read it, and none once it points at nothing", async () => {
    const { element } = benchOf('from = dial "From" value: 2001\nn = nights from: from\nk = keep table: n column: year is: at-least value: 2002');
    await until(() => gaveOf(element, "k") !== "");
    const pointed = () => [...element.querySelectorAll(".st-step.st-pointed")].map((step) => step.getAttribute("data-node"));
    element.querySelector('.wb-board .wb-dial[data-node="from"]')?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(pointed()).toEqual(["n"]);
    element.querySelector(".wb-board")?.dispatchEvent(new Event("pointerleave"));
    expect(pointed()).toEqual([]);
  });

  it("leaves what is lit, and what is open, as they are where it is asked to open the blueprint already open: a link to it followed", async () => {
    const { element, bench } = benchOf('n = nights\nfit = trend table: n y: nights\ndecade = readout "Each decade" value: fit.per-ten');
    await until(() => element.querySelector(".wb-how[data-trace]") !== null);
    element.querySelector<HTMLButtonElement>(".wb-how[data-trace]")?.click();
    element.querySelector<HTMLButtonElement>(".st-key-help")?.click();
    bench.open(bench["work"].example);
    choose(boxOf(element, "n", "place"), "X4");
    expect([element.querySelector(".st-step.st-landed")?.getAttribute("data-node"), element.querySelector<HTMLElement>(".st-chain")?.hidden, element.querySelector(".wb-help") !== null]).toEqual(["fit", false, true]);
  });

  it("says why the reader was taken to a step there only while the line over the board says it: a change made since says another thing, or nothing", async () => {
    const { element } = benchOf('n = nights\nfit = trend table: n y: nights\ndecade = readout "Each decade" value: fit.per-ten');
    await until(() => element.querySelector(".wb-how[data-trace]") !== null);
    element.querySelector<HTMLButtonElement>(".wb-how[data-trace]")?.click();
    const note = element.querySelector<HTMLElement>('.st-step[data-node="fit"] .st-told');
    expect(note?.hidden).toBe(false);
    choose(boxOf(element, "n", "place"), "X4");
    expect([element.querySelector(".st-step.st-landed")?.getAttribute("data-node"), note?.hidden], "still the step taken to, still lit").toEqual(["fit", true]);
  });

  it("stands the board's figures at the top of the window while the board is out of view, saying what a change moved each from, and watches the board no more once the list is gone", async () => {
    const watching: { readonly told: IntersectionObserverCallback; readonly on: Element[]; stopped: boolean }[] = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        private readonly watched: (typeof watching)[number];
        constructor(told: IntersectionObserverCallback) {
          this.watched = { told, on: [], stopped: false };
          watching.push(this.watched);
        }
        observe(on: Element) {
          this.watched.on.push(on);
        }
        unobserve() {}
        disconnect() {
          this.watched.stopped = true;
        }
        takeRecords() {
          return [];
        }
      },
    );
    const { element, bench } = benchOf('from = dial "From" value: 2000\nn = nights from: from\ns = summary table: n column: year\nr = readout "Mean year" value: s.mean');
    await until(() => gaveOf(element, "s") !== "");
    const strip = element.querySelector<HTMLElement>(".st-steps > .wb-strip");
    const board = watching.find((each) => each.on.includes(element.querySelector(".wb-board") as Element));
    expect(strip?.hidden, "the board in view").toBe(true);
    board?.told([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver);
    expect([strip?.hidden, strip?.textContent]).toEqual([false, "Mean year 2002"]);
    typeInto(boxOf<HTMLInputElement>(element, "n", "from"), "2001");
    await until(() => strip?.textContent !== "Mean year 2002");
    expect(strip?.textContent).toBe("Mean year 2003 was 2002");
    bench.stop();
    expect(board?.stopped).toBe(true);
  });
});

describe("the keys pressed on the list", () => {
  /** A key pressed on what is given, as a browser sends it; says whether the list took it, which leaves it to nothing else. */
  const press = (on: Element | null, key: string, more: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...more });
    on?.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it("take back the last change at Ctrl+Z, wherever the keyboard is on the list, a box among it, and do it again at Ctrl+Shift+Z or Ctrl+Y, ⌘ on a Mac doing what Ctrl does, as the help says; any other key is left to what it was pressed on", async () => {
    const element = opened(NIGHTS);
    await until(() => ranWhole(element));
    choose(blankOf(element, "days", "Station"), "X4");
    const column = element.querySelector(".st-steps");
    expect(press(column, "z", { ctrlKey: true }), "taken").toBe(true);
    await until(() => blankOf(element, "days", "Station")?.value === "WU");
    expect(press(blankOf(element, "days", "Station"), "z", { ctrlKey: true, shiftKey: true }), "taken").toBe(true);
    await until(() => blankOf(element, "days", "Station")?.value === "X4");
    expect(press(column, "z", { metaKey: true }), "taken").toBe(true);
    await until(() => blankOf(element, "days", "Station")?.value === "WU");
    expect(press(column, "y", { ctrlKey: true }), "taken").toBe(true);
    await until(() => blankOf(element, "days", "Station")?.value === "X4");
    expect([" ", "a", "f", "Delete"].map((key) => press(element.querySelector('.st-step[data-node="trend"]'), key)), "a space scrolls the page, and a letter is the page's prompt's").toEqual([false, false, false, false]);
    expect(blankOf(element, "days", "Station")?.value, "nothing done again").toBe("X4");
  });
});

describe("a choice of nothing, where the step chooses for itself", () => {
  it("is auto in a list a part in brackets does not hold, though what the step will choose is not known before it has run", () => {
    const bench = new StepsBench({
      kit: aKit,
      files: new FilesInBrowser(async () => ""),
      examples: [{ title: "Nights", slug: "nights", about: "", text: "n = nights\nfit = trend table: n y: nights" }],
      own: { get: () => null, set: () => {} },
      linkTo: String,
      copy: async () => {},
    });
    document.body.replaceChildren(bench.element);
    bench.placed();
    made.push(bench);
    const along = boxOf<HTMLSelectElement>(bench.element, "fit", "x");
    expect([gaveOf(bench.element, "fit"), along?.value, along?.options[0]?.textContent]).toEqual(["", "", "auto"]);
  });
});

describe("what a step reads that a hand does not write", () => {
  it("says, as words, what a step another step hands it is given, with no box to write it in", async () => {
    const { element } = benchOf("n = nights\ns = summary table: n column: year\nt = show-table table: n rows: s.count");
    await until(() => gaveOf(element, "t") !== "");
    expect([stepOf(element, "t"), boxOf(element, "t", "rows")]).toEqual(["Show the first 5 rows of the table", null]);
  });
});

describe("what the list keeps", () => {
  it("keeps the reader's own version saying nowhere a node stands: a list places none, and the canvas, asked for it, lays them out itself", () => {
    const example: Example = { title: "Nights", slug: "nights", about: "", text: 'place = dial "Station" value: X4 @ 0 0\nn = nights place: place @ 240 0' };
    const kept: (string | null)[] = [];
    const bench = new StepsBench({ kit: aKit, files: new FilesInBrowser(async () => ""), examples: [example], own: { get: () => null, set: (_, text) => kept.push(text) }, linkTo: String, copy: async () => {} });
    made.push(bench);
    document.body.replaceChildren(bench.element);
    choose(bench.element.querySelector<HTMLSelectElement>('.st-step[data-node="n"] .st-blank select[aria-label="Station"]'), "WU");
    expect(kept.at(-1)).toBe('place = dial "Station" value: WU\nn = nights place: place');
  });
});

describe("the panels of the list", () => {
  it("open right after the bar, where its last row ends, however many it takes on a phone, and where they are read next, as the canvas's do", () => {
    const element = opened(NIGHTS);
    const bar = element.querySelector(".wb-bar");
    const panels = ["Open another blueprint here", "The blueprint as text", "Help"].map((title) => {
      element.querySelector<HTMLButtonElement>(`button[title^="${title}"]`)?.click();
      const panel = element.querySelector(".wb-examples, .wb-text, .wb-help");
      return [panel?.className, panel !== null && panel?.parentElement === bar?.nextElementSibling];
    });
    expect(panels).toEqual([
      ["wb-examples", true],
      ["wb-text", true],
      ["wb-help", true],
    ]);
  });
});

describe("the list, asked to be the canvas instead", () => {
  const SOURCE = '## Nights\nplace = dial "Station" value: X4\nn = nights place: place\nbars "Nights a year" table: n';

  it("puts the canvas in its place on the blueprint as the list left it, the reader's own choice of the flag, switched off", () => {
    const host = document.createElement("div");
    host.className = "app";
    host.dataset["app"] = "blueprint";
    host.dataset["source"] = SOURCE;
    document.body.append(host);
    const chosen: [string, boolean][] = [];
    const told: string[] = [];
    mountWorkbench(aKit, (flag) => flag === "steps", () => ({ flag: "steps", make: (setting) => new StepsBench(setting) }), undefined, { choose: (flag, on) => chosen.push([flag, on]), told: (what) => told.push(what) })(host);
    choose(host.querySelector<HTMLSelectElement>('.st-step[data-node="n"] .st-blank select[aria-label="Station"]'), "WU");
    const instead = host.querySelector<HTMLButtonElement>("button.st-key-instead");
    expect(instead?.textContent).toBe("Work on it as nodes and wires");
    instead?.click();
    expect(host.querySelector(".st-bench")).toBeNull();
    expect(host.querySelector<HTMLSelectElement>('.workbench .wb-node[data-node="place"] select')?.value, "the station the list chose").toBe("WU");
    expect(chosen).toEqual([["steps", false]]);
    expect(told).toContain("canvas");
  });

  it("offers no way to the canvas where whoever put it on the page gave none", () => {
    const example: Example = { title: "Nights", slug: "nights", about: "", text: "n = nights" };
    const bench = new StepsBench({ kit: aKit, files: new FilesInBrowser(async () => ""), examples: [example], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
    made.push(bench);
    expect(bench.element.querySelector("button.st-key-instead")).toBeNull();
  });
});

describe("a step put in where it reads the steps: One season, year by year", () => {
  const SEASON = "One season, year by year";
  /** The years the chart draws a dot for, as their dots are titled: how many, and from which to which. */
  const chartOf = (element: HTMLElement) => {
    const years = [...(card(element, "The season's mean night, year by year")?.querySelectorAll("svg circle") ?? [])].map((dot) => /(\d{4}):/.exec(dot.textContent ?? "")?.[1]);
    return `${years.length} years, ${years[0]} to ${years.at(-1)}`;
  };
  /** A step's button, by the step and what the button is. */
  const pressOn = (element: HTMLElement, node: string, what: string) => {
    const button = element.querySelector<HTMLButtonElement>(`.st-step[data-node="${node}"] ${what}`);
    if (!button) throw new Error(`no ${what} on ${node}`);
    button.focus();
    button.click();
  };
  const offersIn = (element: HTMLElement) => [...element.querySelectorAll(".st-chooser-group")].map((group) => [...group.querySelectorAll("button.st-offer")].map((button) => button.textContent));
  const value = (element: HTMLElement, year: string) => [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-value")].find((button) => button.dataset["value"] === year);
  /** The step a reader put in, by its node: the one the page did not write. */
  const keptBy = (element: HTMLElement) => [...element.querySelectorAll<HTMLElement>(".st-step")].map((step) => step.dataset["node"] ?? "").find((node) => !["months", "only", "whole", "years", "trend", "lines"].includes(node)) ?? "";
  async function seasonWithAChooser(): Promise<HTMLElement> {
    const element = opened(SEASON);
    await until(() => decadeOf(element) === "+1.12");
    pressOn(element, "years", ".st-add");
    return element;
  }
  async function keptFrom(year: string): Promise<HTMLElement> {
    const element = await seasonWithAChooser();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent === "Keep some years…")?.click();
    value(element, year)?.click();
    await until(() => decadeOf(element) === "+1.01");
    return element;
  }

  it("offers again, once the file the steps read has come, what can come after a step whose chooser opened before it", async () => {
    const element = opened(SEASON);
    pressOn(element, "years", ".st-add");
    const before = offersIn(element).flat();
    await until(() => decadeOf(element) === "+1.12");
    await until(() => offersIn(element).flat().includes("The ten with the most tn — keeps 10 of 19 years"));
    expect(before).not.toContain("The ten with the most tn — keeps 10 of 19 years");
  });

  it("offers after A year a row nothing that could not run on the years — no mean of each value's month, which they have none of — each offer saying what it would give, and tells words that ask for it why", async () => {
    const element = await seasonWithAChooser();
    const [change = [], look = []] = offersIn(element);
    expect(change.filter((offer) => offer?.startsWith("Take from each value the mean of its…"))).toEqual([]);
    expect(change).toContain("The ten with the most tn — keeps 10 of 19 years");
    expect(look).toContain("Fit a straight line through … along… — +1.12 °C a decade");
    typeInto(element.querySelector<HTMLInputElement>(".st-chooser input[type=search]"), "season", false);
    expect(element.querySelector(".st-chooser-none:not([hidden])")?.textContent).toBe("“Take from each value the mean of its…” cannot come here: by: the table has no column month — it has year, tn, rows.");
  });

  /**
   * The time the test below is given: every offer after every step of One
   * season, each put in, run and drawn by the list, and taken back by Undo,
   * two seconds alone, and eight when three checks run at once, as they do
   * when agents commit together. What it holds is that none of them holds an
   * answer back, so none can be left out.
   */
  const EVERY_OFFER = 60_000;
  it("puts in at once, after any step of One season, nothing that would hold back a step that answers now with nothing said", async () => {
    const element = opened(SEASON);
    await until(() => decadeOf(element) === "+1.12");
    const troubled = () => [...element.querySelectorAll(".st-step .st-gave.trouble")].map((gave) => `${gave.closest(".st-step")?.getAttribute("data-node")}: ${gave.textContent}`);
    const held: string[] = [];
    for (const node of ["months", "only", "whole", "years"]) {
      for (let at = 0; ; at += 1) {
        pressOn(element, node, ".st-add");
        const offer = [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")][at];
        if (!offer) {
          pressOn(element, node, ".st-add");
          break;
        }
        const label = offer.textContent;
        offer.click();
        // Values to choose, words to write, or why it cannot come: asked or said in the chooser, and nothing put in.
        if (element.querySelector(".st-chooser")) {
          pressOn(element, node, ".st-add");
          continue;
        }
        await settle();
        if (troubled().length > 0) held.push(`after ${node}, ${label}: ${troubled().join("; ")}`);
        element.querySelector<HTMLButtonElement>("button.st-key-undo")?.click();
        await until(() => decadeOf(element) === "+1.12" && troubled().length === 0);
      }
    }
    expect(held).toEqual([]);
  }, EVERY_OFFER);

  it("offers + Add a step here under A year a row, which opens in place, between it and the step after it, in two groups that say what a choice does, and asks which of the two steps that read the years a filter is to hand them on to", async () => {
    const element = await seasonWithAChooser();
    const add = element.querySelector<HTMLButtonElement>('.st-step[data-node="years"] .st-add');
    expect([add?.textContent, add?.title, add?.getAttribute("aria-expanded")]).toEqual(["+ Add a step here", "Add a step here, after step 4: A year a row", "true"]);
    const chooser = element.querySelector('.st-step[data-node="years"] .st-after .st-chooser');
    expect(chooser?.closest(".st-step")?.nextElementSibling?.getAttribute("data-node")).toBe("trend");
    expect(chooser?.querySelector(".st-chooser-at")?.textContent).toBe("After step 4, A year a row — 19 years, 2007 to 2025.");
    expect([...element.querySelectorAll(".st-chooser-group .st-chooser-title")].map((head) => head.textContent)).toEqual(["Change the rows on their way — what comes after uses them", "Look at them here — nothing after changes"]);
    const [change, look] = offersIn(element);
    expect(change).toContain("Keep some years…");
    expect(look).toContain("Bars of tn, year by year — tn by year, 19 bars");
    expect(element.querySelector(".st-chooser-uses")?.textContent).toBe("Will use them: The season's mean night, year by year Each decade");
    expect([...element.querySelectorAll<HTMLInputElement>(".st-chooser-uses input")].every((box) => box.checked)).toBe(true);
    expect(document.activeElement).toBe(chooser?.querySelector("input[type=search]"));
  });

  it("finds Keep some years… for the word filter", async () => {
    const element = await seasonWithAChooser();
    const search = element.querySelector<HTMLInputElement>(".st-chooser input[type=search]");
    typeInto(search, "filter", false);
    expect(offersIn(element)).toEqual([["Keep some years…"]]);
  });

  it("lists, for Keep some years…, the years from 2007 to 2025, each saying what it keeps, and the one under the pointer what the answer would become, nothing put in yet", async () => {
    const element = await seasonWithAChooser();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent === "Keep some years…")?.click();
    expect(element.querySelector(".st-chooser-asks")?.textContent).toBe("Keep the rows where year is at least …");
    const years = [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-value")].map((button) => button.dataset["value"]);
    expect(years).toEqual(Array.from({ length: 19 }, (_, at) => String(2007 + at)));
    expect(value(element, "2007")?.querySelector(".st-gives")?.textContent).toBe("all 19 years");
    expect(value(element, "2015")?.querySelector(".st-gives")?.textContent).toBe("keeps 11 of 19 years");
    value(element, "2015")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(element.querySelector(".st-chooser-answer")?.textContent).toBe("2015 → Each decade: +1.01 °C a decade, was +1.12.");
    expect(decadeOf(element)).toBe("+1.12");
    expect(keptBy(element)).toBe("");
  });

  it("puts in Keep the rows where year is at least 2015, read by the chart and the trend, as one edit: Each decade 1.12 → 1.01 °C, the chart on 2015 to 2025, the reader taken to the step; and one Undo takes it back whole", async () => {
    const element = await keptFrom("2015");
    const kept = keptBy(element);
    expect(stepOf(element, kept)).toBe("Keep the rows where year is at least 2015");
    expect(gaveOf(element, kept)).toBe("Keeps 11 of 19 years, 2015 to 2025.");
    expect(chartOf(element)).toBe("11 years, 2015 to 2025");
    expect(element.querySelector(".st-chooser")).toBeNull();
    expect(document.activeElement).toBe(element.querySelector(`.st-step[data-node="${kept}"]`));
    expect(element.querySelector(`.st-step[data-node="${kept}"] .st-told`)?.textContent).toBe("Keep rows put after A year a row: The season's mean night, year by year and Each decade now read it.");
    expect(element.querySelector(".wb-report")?.textContent).toContain("Each decade: +1.01 °C a decade, was +1.12.");
    element.querySelector<HTMLButtonElement>("button.st-key-undo")?.click();
    await until(() => decadeOf(element) === "+1.12");
    expect(keptBy(element)).toBe("");
    expect(chartOf(element)).toBe("19 years, 2007 to 2025");
  });

  it("counts a step put in, a value chosen with it, as a step added that feeds the answer, as every bench counts it; words that find nothing, once", async () => {
    const told: string[] = [];
    const element = opened(SEASON, { told: (what) => told.push(what) });
    await until(() => decadeOf(element) === "+1.12");
    told.splice(0);
    pressOn(element, "years", ".st-add");
    typeInto(element.querySelector<HTMLInputElement>(".st-chooser input[type=search]"), "qqxzq", false);
    typeInto(element.querySelector<HTMLInputElement>(".st-chooser input[type=search]"), "", false);
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent === "Keep some years…")?.click();
    value(element, "2015")?.click();
    await until(() => decadeOf(element) === "+1.01");
    await settle();
    expect(told).toEqual(["search-none", "step-added", "answer-moved", "step-feeds-answer"]);
  });

  it("says what the step put in applies to, and a chip taken off leaves the chart on every year, the trend on the years kept, as one edit", async () => {
    const element = await keptFrom("2015");
    const kept = keptBy(element);
    const chips = () => [...element.querySelectorAll(`.st-step[data-node="${kept}"] .st-applies .st-chip`)].map((chip) => chip.textContent);
    expect(element.querySelector(`.st-step[data-node="${kept}"] .st-applies`)?.firstChild?.textContent).toBe("Applies to");
    expect(chips()).toEqual(["The season's mean night, year by year✕", "Each decade✕"]);
    const off = element.querySelector<HTMLButtonElement>(`.st-step[data-node="${kept}"] .st-chip-off`);
    expect(off?.title).toBe("Take The season's mean night, year by year off this step: it reads A year a row again");
    off?.click();
    await until(() => chartOf(element) === "19 years, 2007 to 2025");
    expect(decadeOf(element)).toBe("+1.01");
    expect(chips()).toEqual(["Each decade✕"]);
    expect(element.querySelector<HTMLButtonElement>("button.st-key-undo")?.title).toBe("Undo: The season's mean night, year by year reads A year a row again (Ctrl+Z)");
    element.querySelector<HTMLButtonElement>("button.st-key-undo")?.click();
    await until(() => chartOf(element) === "11 years, 2015 to 2025");
    expect(chips()).toHaveLength(2);
  });

  it("closes what a second press on + Add a step here or ⋯ opened, each saying it is closed again", async () => {
    const element = await seasonWithAChooser();
    const add = element.querySelector<HTMLButtonElement>('.st-step[data-node="years"] .st-add');
    pressOn(element, "years", ".st-add");
    expect([element.querySelector(".st-chooser"), add?.getAttribute("aria-expanded")]).toEqual([null, "false"]);
    pressOn(element, "years", ".st-more");
    const more = element.querySelector<HTMLButtonElement>('.st-step[data-node="years"] .st-more');
    expect([element.querySelector(".st-menu") !== null, more?.getAttribute("aria-expanded")]).toEqual([true, "true"]);
    pressOn(element, "years", ".st-more");
    expect([element.querySelector(".st-menu"), more?.getAttribute("aria-expanded")]).toEqual([null, "false"]);
  });

  it("hands a step put in on to only the steps ticked, and says only those read it", async () => {
    const element = await seasonWithAChooser();
    element.querySelector<HTMLInputElement>(".st-chooser-uses input[value=lines]")?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent === "Keep some years…")?.click();
    value(element, "2015")?.click();
    await until(() => decadeOf(element) === "+1.01");
    const kept = keptBy(element);
    expect([element.querySelector(`.st-step[data-node="${kept}"] .st-told`)?.textContent, chartOf(element)]).toEqual(["Keep rows put after A year a row: Each decade now reads it.", "19 years, 2007 to 2025"]);
  });

  it("says of a filter handed on to neither step that reads the years that it changes no answer, where it would say nothing reads it, drawn dashed; the answers as they were", async () => {
    const element = await seasonWithAChooser();
    // Each unticked as a hand does, one after the other: the offers are drawn again as each is.
    const ticked = () => element.querySelector<HTMLInputElement>(".st-chooser-uses input:checked");
    for (let box = ticked(); box !== null; box = ticked()) box.click();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent === "Keep some years…")?.click();
    value(element, "2015")?.click();
    const kept = keptBy(element);
    const step = element.querySelector<HTMLElement>(`.st-step[data-node="${kept}"]`);
    await until(() => (step?.querySelector(".st-gave")?.textContent ?? "").startsWith("Keeps "));
    expect([step?.classList.contains("st-quiet"), step?.querySelector(".st-quiet-said")?.textContent, step?.querySelector<HTMLElement>(".st-applies")?.hidden]).toEqual([true, "Changes no answer: what it gives goes to no picture on the board.", true]);
    expect([decadeOf(element), chartOf(element)]).toEqual(["+1.12", "19 years, 2007 to 2025"]);
  });

  it("puts the keyboard back on the step a chip was taken off, where the chip was", async () => {
    const element = await keptFrom("2015");
    const kept = keptBy(element);
    const off = element.querySelector<HTMLButtonElement>(`.st-step[data-node="${kept}"] .st-chip-off`);
    // Pressed as a hand presses it, the keyboard on it: the chip goes with what it said.
    off?.focus();
    off?.click();
    await until(() => chartOf(element) === "19 years, 2007 to 2025");
    expect([off?.isConnected, document.activeElement]).toEqual([false, element.querySelector(`.st-step[data-node="${kept}"]`)]);
  });

  it("says nothing of what a picture a reader put in applies to, since nothing reads it", async () => {
    const element = await seasonWithAChooser();
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent?.startsWith("Bars of tn, year by year"))?.click();
    await until(() => element.querySelectorAll(".st-step").length === 7);
    const put = keptBy(element);
    expect([put, element.querySelector(`.st-step[data-node="${put}"] .st-applies:not([hidden])`)]).toEqual([expect.stringMatching(/^bars/), null]);
  });

  it("says nothing of what a step the page wrote applies to", async () => {
    const element = opened(SEASON);
    await until(() => decadeOf(element) === "+1.12");
    expect(element.querySelectorAll(".st-applies:not([hidden])")).toHaveLength(0);
  });

  it("takes a step out from its menu, the chain joined again: the chart and the trend read A year a row again", async () => {
    const element = await keptFrom("2015");
    const kept = keptBy(element);
    pressOn(element, kept, ".st-more");
    expect([...element.querySelectorAll(".st-menu button")].map((button) => button.textContent)).toEqual(["Rename…", "Take it out", "See its rows", "✕"]);
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-out")?.click();
    await until(() => decadeOf(element) === "+1.12");
    expect(keptBy(element)).toBe("");
    expect(chartOf(element)).toBe("19 years, 2007 to 2025");
    expect(element.querySelector(".st-status")?.textContent, "the trend by the name its chip and the chooser give it").toBe("Keep rows taken out: The season's mean night, year by year and Each decade now read A year a row. Undo brings it back.");
    element.querySelector<HTMLButtonElement>("button.st-key-undo")?.click();
    await until(() => decadeOf(element) === "+1.01");
    expect([keptBy(element) !== "", chartOf(element)], "one Undo brings it back, and the years it kept").toEqual([true, "11 years, 2015 to 2025"]);
  });

  it("takes a step the page wrote out, the chain joined again: A year a row reads what Only one season keeps", async () => {
    const element = opened(SEASON);
    await until(() => decadeOf(element) === "+1.12");
    pressOn(element, "whole", ".st-more");
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-out")?.click();
    await until(() => element.querySelector('.st-step[data-node="whole"]') === null && decadeOf(element) !== "");
    const said = "Only the months measured whole taken out: A year a row now reads Only one season. Undo brings it back.";
    expect(element.querySelector(".st-status")?.textContent).toBe(said);
    const there = element.querySelector('.st-step[data-node="years"]');
    expect([document.activeElement, there?.querySelector(".st-told")?.textContent], "said at the step that stands where it stood, the keyboard on it: on a phone the line over the steps is screens away").toEqual([there, said]);
    element.querySelector<HTMLButtonElement>("button.st-key-undo")?.click();
    await until(() => element.querySelector('.st-step[data-node="whole"]') !== null && decadeOf(element) === "+1.12");
  });

  it("names a step the same wherever it is named: the trend, which has no title of its own, by the figure it works out, where what comes after it opens, in its menu, in the field that renames it and in the step that draws its line", async () => {
    const element = opened(SEASON);
    await until(() => decadeOf(element) === "+1.12");
    expect(element.querySelector('.st-step[data-node="trend"] .st-add')?.getAttribute("title")).toBe("Add a step here, after step 5: Each decade");
    expect(stepOf(element, "lines")).toBe("Draw a line of tn along year, with the fitted line from Each decade");
    pressOn(element, "trend", ".st-add");
    expect(element.querySelector(".st-chooser-at")?.textContent).toMatch(/^After step 5, Each decade — /);
    pressOn(element, "trend", ".st-more");
    expect(element.querySelector(".st-menu")?.getAttribute("aria-label")).toBe("Step 5, Each decade");
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-rename")?.click();
    expect(element.querySelector<HTMLInputElement>(".st-menu-name input")?.value).toBe("Each decade");
  });

  it("calls a step renamed by its new name wherever the list names it: the trend renamed Decade slope, in the step that draws its line, what opens after it, its menu, what asks which steps use the rows, what a step put in applies to, and the line that says it was taken out", async () => {
    const element = opened(SEASON);
    await until(() => decadeOf(element) === "+1.12");
    pressOn(element, "trend", ".st-more");
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-rename")?.click();
    const field = element.querySelector<HTMLInputElement>(".st-menu-name input");
    if (field) field.value = "Decade slope";
    element.querySelector("form.st-menu-name")?.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(element.querySelector('.st-step[data-node="trend"] .st-name')?.textContent).toBe("Decade slope");
    expect(stepOf(element, "lines")).toBe("Draw a line of tn along year, with the fitted line from Decade slope");
    expect(element.querySelector('.st-step[data-node="trend"] .st-add')?.getAttribute("title")).toBe("Add a step here, after step 5: Decade slope");
    pressOn(element, "trend", ".st-more");
    expect(element.querySelector(".st-menu")?.getAttribute("aria-label")).toBe("Step 5, Decade slope");
    pressOn(element, "years", ".st-add");
    expect(element.querySelector(".st-chooser-uses")?.textContent).toBe("Will use them: The season's mean night, year by year Decade slope");
    [...element.querySelectorAll<HTMLButtonElement>(".st-chooser button.st-offer")].find((button) => button.textContent === "Keep some years…")?.click();
    value(element, "2015")?.click();
    await until(() => decadeOf(element) === "+1.01");
    const kept = keptBy(element);
    expect([...element.querySelectorAll(`.st-step[data-node="${kept}"] .st-applies .st-chip`)].map((chip) => chip.textContent)).toEqual(["The season's mean night, year by year✕", "Decade slope✕"]);
    expect(element.querySelector(`.st-step[data-node="${kept}"] .st-told`)?.textContent).toBe("Keep rows put after A year a row: The season's mean night, year by year and Decade slope now read it.");
    pressOn(element, "trend", ".st-more");
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-out")?.click();
    await until(() => element.querySelector('.st-step[data-node="trend"]') === null);
    expect(element.querySelector(".st-status")?.textContent).toBe("Decade slope taken out. Undo brings it back.");
  });

  it("writes nothing where a step is renamed what it is already called: nothing to undo, and no name said over it that was not", async () => {
    const element = opened(SEASON);
    await until(() => decadeOf(element) === "+1.12");
    pressOn(element, "trend", ".st-more");
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-rename")?.click();
    element.querySelector("form.st-menu-name")?.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(element.querySelector(".st-menu")).toBeNull();
    expect(element.querySelector<HTMLButtonElement>("button.st-key-undo")?.disabled).toBe(true);
    expect(element.querySelector('.st-step[data-node="trend"] .st-name:not([hidden])')).toBeNull();
    expect(document.activeElement, "the keyboard back on the step").toBe(element.querySelector('.st-step[data-node="trend"]'));
  });

  it("leaves Ctrl+Z to the field a step's new name is written in: the name is not written until Enter, and the change before it stays", async () => {
    const element = await keptFrom("2015");
    const kept = keptBy(element);
    pressOn(element, kept, ".st-more");
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-rename")?.click();
    const field = element.querySelector<HTMLInputElement>(".st-menu-name input");
    if (field) field.value = "From 2015";
    const undo = new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true, cancelable: true });
    field?.dispatchEvent(undo);
    await settle();
    expect([undo.defaultPrevented, keptBy(element), decadeOf(element)]).toEqual([false, kept, "+1.01"]);
    expect(element.querySelector<HTMLInputElement>(".st-menu-name input")?.value).toBe("From 2015");
  });

  it("takes the last step out, the keyboard on the one then last, said there", async () => {
    const element = opened(SEASON);
    await until(() => decadeOf(element) === "+1.12");
    pressOn(element, "lines", ".st-more");
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-out")?.click();
    await until(() => element.querySelector('.st-step[data-node="lines"]') === null);
    const last = element.querySelector('.st-step[data-node="trend"]');
    expect([document.activeElement, last?.querySelector(".st-told")?.textContent], "said without the wires a list never shows").toEqual([last, "The season's mean night, year by year taken out. Undo brings it back."]);
  });

  it("says a step taken out that leaves no chain to join without the wires a list never shows, and the dials that turned only it going with it", async () => {
    const element = opened(NIGHTS);
    await until(() => ranWhole(element));
    pressOn(element, "days", ".st-more");
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-out")?.click();
    await until(() => element.querySelector('.st-step[data-node="days"]') === null);
    expect(element.querySelector(".st-status")?.textContent).toBe("Days of a kind taken out, and with it Station and Kind of day, which turned nothing else. Undo brings them back.");
  });

  it("renames a step from its menu, the name said over its sentence and wherever the step is named", async () => {
    const element = opened(SEASON);
    await until(() => decadeOf(element) === "+1.12");
    expect(element.querySelector('.st-step[data-node="years"] .st-name')?.textContent).toBe("A year a row");
    pressOn(element, "years", ".st-more");
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-rename")?.click();
    const field = element.querySelector<HTMLInputElement>(".st-menu-name input");
    expect(field?.value).toBe("A year a row");
    if (field) field.value = "Each summer";
    element.querySelector("form.st-menu-name")?.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(element.querySelector(".st-menu")).toBeNull();
    expect(element.querySelector('.st-step[data-node="years"] .st-name')?.textContent).toBe("Each summer");
    expect(element.querySelector<HTMLButtonElement>('.st-step[data-node="years"] .st-add')?.title).toBe("Add a step here, after step 4: Each summer");
  });

  it("shows the rows a step gave under it, from its menu, until they are put away", async () => {
    const element = opened(SEASON);
    await until(() => decadeOf(element) === "+1.12");
    pressOn(element, "years", ".st-more");
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-rows")?.click();
    const rows = element.querySelector('.st-step[data-node="years"] .st-rows');
    expect(rows?.querySelector("table")).not.toBeNull();
    expect(rows?.textContent).toContain("2007");
    pressOn(element, "years", ".st-more");
    expect(element.querySelector(".st-menu .st-menu-rows")?.textContent).toBe("Put its rows away");
    element.querySelector<HTMLButtonElement>(".st-menu .st-menu-rows")?.click();
    expect(element.querySelector('.st-step[data-node="years"] .st-rows')).toBeNull();
  });

  it("closes on Escape, the keyboard back on the button that opened it, and once the blueprint changes under it", async () => {
    const element = await seasonWithAChooser();
    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    document.activeElement?.dispatchEvent(escape);
    expect(element.querySelector(".st-chooser")).toBeNull();
    expect(escape.defaultPrevented, "the list's, one thing let go of at a time, and not the page's too").toBe(true);
    expect(document.activeElement).toBe(element.querySelector('.st-step[data-node="years"] .st-add'));
    pressOn(element, "years", ".st-add");
    choose(dialOf(element, "Season"), "winter");
    expect(element.querySelector(".st-chooser")).toBeNull();
  });
});
