// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../platform/blueprint/aKit";
import { nodeShapeOf } from "../../platform/blueprint/layout/nodeShapeOf";
import { blueprintKitOf } from "../../platform/plugin/blueprintKitOf";
import { wordsOf } from "../../platform/plugin/wordsOf";
import { mountWorkbench } from "../../platform/workbench/browser/mountWorkbench";
import { plainKitOf } from "../../platform/workbench/plainKitOf";
import { workbenchSaid } from "../../platform/workbench/said/workbenchSaid";
import { allFeatures } from "../allFeatures";
import { plainFeature } from "./plainFeature";
import { plainWords } from "./plainWords";

/** The words a reader who has never wired anything does not know, which plain words are for. */
const JARGON = /\b(?:un|re)?(?:nodes?|pins?|wir(?:e|es|ed|ing)|canvas(?:es)?|dials?|dialled|boards?|readouts?|outputs?|inputs?)\b/i;
/** The first of them some words use: the rocket's "on board" is a ship's, not the board's. */
const jargonIn = (words: string) => words.replace(/\bon board\b/gi, "").match(JARGON)?.[0] ?? null;
const isOn = (flag: string) => flag === "plain";

/**
 * What each way the phrasebook has of saying something is given to say, so
 * that every sentence it can say is read here: one written later, with no
 * sample, is a failure until it has one.
 */
const SAMPLES: Readonly<Record<string, readonly (readonly unknown[])[]>> = {
  opened: [["Nights"]],
  draft: [[true], [false]],
  resumed: [[true], [false]],
  notApplied: [[3]],
  added: [["Bar chart", ["Nights"]], ["Setting", [], "place of Nights"], ["Nights", []]],
  putAfter: [["Keep some years", "A year a row", ["Line chart"]], ["Keep some years", "A year a row", ["Line chart", "Straight-line trend"]]],
  setBeside: [
    ["Group rows", "Nights", ["Bar chart"]],
    ["Combine two tables", "Nights", ["Bar chart", "Straight-line trend"], ["Hours"]],
  ],
  "choosingAfter.hand": [["Nights"]],
  "choosingAfter.fingers": [["Nights"]],
  dialled: [["place"]],
  wired: [["table of Nights", "table of Bar chart"]],
  notWired: [["a table cannot go into place, which takes some words"]],
  readsNow: [["Straight-line trend", "table", "Days of a kind"], ["Bar chart", "fitted line", "fitted line of Straight-line trend"]],
  readsAlready: [["Keep some rows", "table", "Nights"]],
  cannotTake: [["Number", "a table"]],
  "holding.hand": [["Nights"]],
  "holding.fingers": [["Nights"]],
  "holdingOn.hand": [["Keep some rows", "Keep some rows"]],
  "holdingOn.fingers": [["Keep some rows", "Keep some rows"]],
  "which.asked": [["Combine two tables", "Nights"]],
  "which.inPlaceOf": [["Hours"]],
  "which.hand": [["Combine two tables"]],
  "which.fingers": [["Combine two tables"]],
  takenAway: [[["Nights"]], [["Nights", "Bar chart"]], [["Nights"], ["Place"]], [["Nights", "Bar chart"], ["Place", "From"]]],
  takenOut: [
    [["Keep some rows"], [{ from: "A year a row", readers: ["Line chart", "Straight-line trend"] }]],
    [["Keep some rows", "Sort rows"], [{ from: "Nights", readers: ["Bar chart"] }]],
    [["Keep some rows"], [{ from: "Nights", readers: ["Bar chart"] }], ["From"]],
  ],
  unwired: [["place of Nights"]],
  refit: [["keeps the rows where year is 2000", "keeps the rows where month is 7", ["Month set to 7"]]],
  dialSet: [["Month", "7"], ["Month", ""]],
  leftAsking: [["Nights", "Place", true], ["Nights", "Trend", false]],
  unwiredOut: [["table of Nights", 1], ["table of Nights", 3]],
  pinOf: [["place", "Nights"]],
  gives: [["Nights", "table"]],
  node: [["Bar chart", "A bar a row."]],
  canBe: [["from", "from 1990 to 2030"]],
  pin: [[{ name: "table", type: "a table", flowing: "5 rows", side: "output" }], [{ name: "from", type: "a number", side: "input", hint: "the first year" }]],
  carries: [["a table", "5 rows", "a setting's value"]],
  letGoInto: [["place of Nights"]],
  notHere: [["a table cannot go into place"]],
  turns: [["Place", ["place of Nights"]], ["Place", []]],
  comesFrom: [["Nights a year", "Bar chart"]],
  holdsBack: [["Straight-line trend", "Each decade"]],
  worksOut: [["Each decade", "Straight-line trend"]],
  workedOut: [["Each decade", "Straight-line trend"], ["Bar chart", null]],
  nothingWorksOut: [["Each decade"]],
  "foot.unknown": [["weather"]],
  "next.nothingAfter": [["Nights"]],
  "next.coming": [["Nights"]],
  "next.take": [["Bar chart"]],
  "next.shown": [["for each ten"]],
  "bench.dialFoot": [["Badalona"]],
  "bench.plus": [["A year a row"], ["Straight-line trend", "for each ten"]],
  "nodes.promoteLabel": [["place"]],
  "nodes.renameItLabel": [["Nights"]],
  "nodes.takeOutLabel": [["Nights"]],
  "nodes.unknown": [["weather"]],
  "board.empty": [[["Bar chart", "Line chart", "Scatter chart"]]],
  "board.heldBack": [["Straight-line trend", "a trend needs tn for at least two different years, and has none"], ["Straight-line trend", ""]],
  "board.noRows": [["Keep some rows", [288], false], ["Keep some rows", [1], false], ["Your numbers", [], true], ["Station", [], false], ["Join", [12, 1], false]],
  "board.find": [["Straight-line trend"]],
  "board.howOf": [["Each decade"]],
  undone: [["Station set to el Raval"], [""]],
  redone: [["Station set to el Raval"], [""]],
  "edit.set": [["Station", "el Raval"]],
  "edit.cleared": [["value"]],
  "edit.written": [["Keep some rows", ["value 2015", "is at least"]]],
  "edit.value": [["value", "2015"]],
  "edit.lines": [["text", 3]],
  "edit.added": [[["Bar chart"]], [["Nights", "Bar chart", "Sort rows", "Group rows"]]],
  "edit.addedFrom": [["Straight-line trend", "Nights"]],
  "edit.addedInto": [["Nights", "Bar chart"]],
  "edit.putAfter": [["Keep some rows", "A year a row"]],
  "edit.dialled": [["Station"], ["of", "Straight-line trend"]],
  "edit.takenOut": [[["Keep some rows"]], [["Nights", "Bar chart", "Sort rows", "Group rows"]]],
  "edit.wired": [["Nights", "Bar chart"]],
  "edit.unwired": [[["Bar chart"]], [["Bar chart", "Straight-line trend"]]],
  "edit.rewired": [[3]],
  "edit.renamed": [["Bar chart", "Nights a year"]],
  "edit.moved": [[["Bar chart"]], [["Nights", "Bar chart", "Sort rows", "Group rows"]]],
  "edit.reordered": [[["Bar chart", "Line chart"]], [["Nights", "Bar chart", "Sort rows", "Group rows"]]],
  "bench.undo": [["Station set to el Raval"], [""]],
  "yours.about": [["Nights"]],
  "yours.begun": [["Nights"]],
  "yours.takenIn": [["Nights"]],
  "yours.thrownAway": [["Nights"]],
  "bench.redo": [["Station set to el Raval"], [""]],
  "report.done": [["Station set to el Raval"], [""]],
  "report.undone": [["Station set to el Raval"], [""]],
  "report.redone": [["Station set to el Raval"], [""]],
  "report.figure": [["Each decade", "+16.53 days a decade", "+5.65"], ["Each decade", "+16.53 days a decade"]],
  "report.redrawn": [[["Days a year"]], [["Days a year", "Bar chart", "Line chart", "Scatter chart"]]],
  "report.stopped": [[["Each decade"]], [["Days a year", "Bar chart", "Line chart", "Scatter chart"]]],
  "report.was": [["+5.65"]],
};

/** Every sentence a phrasebook can say, by where it is in it, and the ways of saying something there is no sample for. */
function sentencesOf(value: unknown, path = "", out: { said: [string, string][]; unsampled: string[] } = { said: [], unsampled: [] }) {
  if (typeof value === "string") out.said.push([path, value]);
  else if (typeof value === "function") {
    const samples = SAMPLES[path];
    if (!samples) out.unsampled.push(path);
    for (const sample of samples ?? []) out.said.push([path, (value as (...args: unknown[]) => string)(...sample)]);
  } else if (Array.isArray(value)) for (const each of value) sentencesOf(each, path, out);
  else if (value && typeof value === "object") for (const [key, each] of Object.entries(value)) sentencesOf(each, path ? `${path}.${key}` : key, out);
  return out;
}

/** Everything an element says to a reader: its words, and what it is called where they are not seen — titles, names, placeholders. */
function wordsOf_(root: Element): string[] {
  const words: string[] = [];
  // One walk over the elements and the words between them, where a list of every element was made and read twice over: the hands listen over a hundred times a walk, and the lists took a third of it.
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let node: Node | null = root; node; node = walker.nextNode()) {
    if (node instanceof Element) for (const name of ["title", "aria-label", "placeholder"]) words.push(node.getAttribute(name) ?? "");
    // What a box for text holds is the reader's own, or the page's, and not what the workbench says.
    else if (!(node.parentNode instanceof HTMLTextAreaElement)) words.push(node.textContent ?? "");
  }
  // The space between words and a button after them is no word.
  return words.map((said) => said.trim()).filter((said) => said !== "");
}

/**
 * What a place the hands reach was known to say there and was not heard,
 * each as the place and the words. Looked up among what was heard rather than
 * searched for in it: a walk hears some fifty thousand words, and searching
 * them through for each of fifty took longer than the walk itself.
 */
function unheard(heard: readonly (readonly [string, string])[], reached: readonly (readonly [string, string])[]): string[] {
  const said = new Set(heard.map((pair) => JSON.stringify(pair)));
  return reached.filter((pair) => !said.has(JSON.stringify(pair))).map(([at, words]) => `${at}: ${words}`);
}

/**
 * The page's blueprints a hand goes over: one with a node of every sort the
 * workbench speaks of — a source, a picture, a statistic that gives numbers,
 * two filters one dial turns, a dial no one has named, a kind there is none
 * of, and a picture it holds back — and one that paints nothing.
 */
const SOURCE = [
  "## Nights",
  "# The nights of each year, and what is made of them.",
  "n = nights @ 0 0",
  "b = bars table: n @ 400 0",
  "t = trend table: n @ 400 300",
  'k = keep "Some years" table: n column: year is: at-least value: w @ 400 600',
  'o = keep "The others" table: n column: year is: at-least value: w @ 400 900',
  'w = dial "From" value: 2001 @ -400 600',
  "v = dial value: 3 @ -400 900",
  "u = weather @ 800 900",
  'x = bars "Of the weather" table: u @ 1200 900',
  "",
  "## Alone",
  "# The nights alone.",
  "m = nights @ 0 0",
].join("\n");
/** The kind of each of its nodes, for where their pins are drawn; one added by hand is known by its role. */
const KINDS: Readonly<Record<string, string>> = { n: "nights", b: "bars", t: "trend", k: "keep", o: "keep", w: "dial", v: "dial" };
type End = readonly [node: string, pin: string, side: "inputs" | "outputs"];
const Pointer = (window.PointerEvent ?? MouseEvent) as typeof MouseEvent;
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

/** A workbench on a page of those blueprints, in the words a flag asks for, and what it says, heard wherever a hand has been. */
function mounted(isOn: (flag: string) => boolean) {
  const host = document.createElement("div");
  host.className = "app";
  host.dataset["app"] = "blueprint";
  host.dataset["source"] = SOURCE;
  document.body.append(host);
  mountWorkbench(aKit, isOn, () => undefined, () => wordsOf(allFeatures, isOn))(host);
  const bench = host.querySelector<HTMLElement>(".workbench")!;
  const heard: (readonly [string, string])[] = [];
  const listen = (what: string) => heard.push(...wordsOf_(bench).map((words) => [what, words] as const));
  return { bench, heard, listen };
}

/**
 * Everything the workbench says, as a hand goes over it: opened, run, a node
 * chosen and every pin pointed at, the menu, the panels, a value put on the
 * board and the board pointed at, and the way to the step that holds a
 * picture back, a number offered as what comes next and
 * taken, and how it is worked out asked and the way there pointed at, a filter given another column its dial cannot follow, wires drawn
 * where they cannot go, Undo, a node taken away, what a node with nothing to
 * work on gives, a picture with nothing to paint, a wire drawn, chosen and
 * taken away, a wire let go in empty space and what comes next taken, a
 * filter put in after the node chosen from the menu, a dot pressed and a
 * box after it, which holds the next, the question of which input reads it,
 * a box that reads it, one that cannot and one that does already, another
 * example, which paints nothing, and the whole window; there, New asked where the data
 * comes from, a blueprint of the reader's own begun, found among the
 * blueprints, renamed where it stands, and thrown away once asked again.
 */
async function heardAt(isOn: (flag: string) => boolean): Promise<(readonly [string, string])[]> {
  const { bench, heard, listen } = mounted(isOn);
  const canvas = bench.querySelector<HTMLElement>(".wb-canvas")!;
  const node = (id: string) => bench.querySelector<HTMLElement>(`.wb-node[data-node="${id}"]`)!;
  const pointAt = (element: Element | null | undefined) => element?.dispatchEvent(new Event("pointerover", { bubbles: true }));
  const click = (title: string) => bench.querySelector<HTMLElement>(`button[title^="${title}"]`)!.click();
  const key = (name: string, extra: KeyboardEventInit = {}) => canvas.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...extra }));
  const inMenu = (name: string) => bench.querySelector(".wb-menu input")!.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true }));
  /** Where a point of the blueprint is drawn on the canvas, as it is looked at now. */
  const onScreen = (x: number, y: number) => {
    const [dx = 0, dy = 0, zoom = 1] = (/translate\((-?[\d.e-]+)px, (-?[\d.e-]+)px\) scale\(([\d.e-]+)\)/.exec(bench.querySelector<HTMLElement>(".wb-world")!.style.transform) ?? []).slice(1).map(Number);
    return { clientX: dx + x * zoom, clientY: dy + y * zoom };
  };
  const placed = (id: string, x: number, y: number) => onScreen(Number.parseFloat(node(id).style.left) + x, Number.parseFloat(node(id).style.top) + y);
  const pinAt = ([id, pin, side]: End) => {
    const at = nodeShapeOf(aKit.kinds.get(KINDS[id] ?? (node(id).className.includes("wb-role-paint") ? "bars" : "dial")))[side].get(pin)!;
    return placed(id, at.x, at.y);
  };
  /** A wire drawn out of a pin, onto another or into empty space, heard while it is held and once it is let go. */
  const drag = (from: End, to: End | "empty space", extra: MouseEventInit = {}) => {
    const start = pinAt(from);
    const end = to === "empty space" ? { clientX: start.clientX + 3000, clientY: start.clientY + 3000 } : pinAt(to);
    const onto = to === "empty space" ? to : to.join(".");
    node(from[0]).querySelector(`.wb-pin[data-pin="${from[1]}"][data-side="${from[2].slice(0, -1)}"]`)!.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0, ...start, ...extra }));
    canvas.dispatchEvent(new Pointer("pointermove", { bubbles: true, ...end }));
    listen(`dragging ${from.join(".")} to ${onto}`);
    canvas.dispatchEvent(new Pointer("pointerup", { bubbles: true, ...end }));
    listen(`dropped ${from.join(".")} on ${onto}`);
  };
  const choose = (id: string) => {
    const at = placed(id, 20, 10);
    node(id).querySelector(".wb-head")!.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0, ...at }));
    canvas.dispatchEvent(new Pointer("pointerup", { bubbles: true, ...at }));
  };
  const wireInto = (id: string, pin: string) => [...bench.querySelectorAll<SVGElement>(".wb-wire-hit")].find((path) => path.dataset["to"] === `${id}\u0000${pin}`)!;

  listen("opened");
  await settle();
  listen("run");
  choose("n");
  listen("Nights chosen");
  pointAt(bench.querySelector(".wb-plus"));
  listen("a ＋ on a wire out of Nights pointed at");
  for (const pin of bench.querySelectorAll(".wb-pin, .wb-head")) {
    pointAt(pin);
    listen("pointed at");
  }
  node("n").querySelector<HTMLElement>(".wb-peek")!.click();
  listen("its table looked at");
  key("Escape");
  // Nights let go of, so that the menu adds a node of any kind standing on its own, as it does with nothing chosen.
  key("Escape");
  click("Add a");
  for (const _ of bench.querySelectorAll(".wb-menu [role=option]")) {
    listen("the menu");
    bench.querySelector(".wb-menu")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  }
  bench.querySelector(".wb-menu")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  for (const panel of ["Help", "The blueprint as text", "Open another"]) {
    click(panel);
    listen(panel);
    click(panel);
  }
  click("The blueprint as text");
  const area = bench.querySelector<HTMLTextAreaElement>(".wb-text-area")!;
  area.value = UNREADABLE;
  area.dispatchEvent(new Event("input"));
  listen("a text that cannot be read typed");
  // Thrown away, so that what was typed is not kept to be shown again.
  [...bench.querySelectorAll<HTMLButtonElement>(".wb-text button")].find((button) => button.textContent === "Throw away")!.click();
  click("The blueprint as text");
  node("n").querySelector<HTMLElement>(".wb-promote")!.click();
  await settle();
  listen("a value promoted");
  for (const each of bench.querySelectorAll(".wb-dial, .bp-card")) {
    pointAt(each);
    listen("its answers pointed at");
  }
  for (const way of bench.querySelectorAll(".bp-problem [data-node]")) {
    pointAt(way);
    listen("the way to a step that holds a picture back pointed at");
  }
  choose("t");
  listen("the trend chosen");
  bench.querySelector<HTMLElement>(".wb-next button")!.click();
  await settle();
  listen("a number of it taken from what comes next");
  bench.querySelector<HTMLElement>('.bp-card:has(.bp-readout) .wb-how')!.click();
  listen("how the number is worked out asked");
  pointAt(bench.querySelector('.bp-card:has(.bp-readout) .wb-how'));
  listen("the way to how the number is worked out pointed at");
  const column = [...node("k").querySelectorAll(".wb-row.wb-in")].find((row) => row.querySelector('.wb-pin[data-pin="column"]'))!.querySelector("select")!;
  column.value = "nights";
  column.dispatchEvent(new Event("change", { bubbles: true }));
  listen("a filter given another column");
  drag(["n", "table", "outputs"], ["n", "from", "inputs"]);
  drag(["n", "table", "outputs"], ["w", "value", "inputs"]);
  drag(["n", "table", "outputs"], ["b", "table", "inputs"], { altKey: true });
  key("z", { ctrlKey: true });
  listen("undone");
  key("z", { ctrlKey: true, shiftKey: true });
  listen("done again");
  choose("b");
  key("Delete");
  listen("taken away");
  await settle();
  node("t").querySelector<HTMLElement>(".wb-peek")!.click();
  listen("what a node given nothing to work on gives looked at");
  key("Escape");
  click("Add a");
  const search = bench.querySelector<HTMLInputElement>(".wb-menu input")!;
  search.value = "chart";
  search.dispatchEvent(new Event("input"));
  inMenu("Enter");
  await settle();
  listen("a picture added with nothing to paint");
  const lone = bench.querySelector<HTMLElement>(".wb-node.selected")!.dataset["node"]!;
  drag(["n", "table", "outputs"], [lone, "table", "inputs"]);
  pointAt(wireInto(lone, "table"));
  listen("a wire pointed at");
  wireInto(lone, "table").dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0 }));
  canvas.dispatchEvent(new Pointer("pointerup", { bubbles: true, button: 0 }));
  listen("a wire chosen");
  key("Delete");
  listen("the wire chosen taken away");
  drag(["n", "table", "outputs"], "empty space");
  inMenu("Enter");
  await settle();
  listen("what comes next taken");
  const next = bench.querySelector<HTMLElement>(".wb-node.selected")!.dataset["node"]!;
  choose("n");
  click("Add a");
  listen("the menu, a node chosen");
  const filter = bench.querySelector<HTMLInputElement>(".wb-menu input")!;
  filter.value = "filter";
  filter.dispatchEvent(new Event("input"));
  inMenu("Enter");
  await settle();
  listen("a filter put in after the node chosen");
  key("Delete");
  listen("a filter taken out");
  /** A dot of a node of a kind pressed and let go where it came down: held, for the box pressed next to read. */
  const tapDot = (id: string, kind: string, pin: string) => {
    const at = nodeShapeOf(aKit.kinds.get(kind)).outputs.get(pin)!;
    const point = placed(id, at.x, at.y);
    node(id).querySelector(`.wb-pin[data-pin="${pin}"][data-side="output"]`)!.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0, ...point }));
    canvas.dispatchEvent(new Pointer("pointerup", { bubbles: true, button: 0, ...point }));
  };
  tapDot(next, "keep", "table");
  listen("a dot pressed");
  choose("o");
  listen("a box pressed, a step that gives on what it is handed");
  key("Escape");
  tapDot("v", "dial", "value");
  choose("k");
  listen("which setting asked");
  key("Escape");
  tapDot("t", "trend", "line");
  choose(lone);
  listen("a box pressed that reads it");
  tapDot("n", "nights", "table");
  choose([...bench.querySelectorAll<HTMLElement>(".wb-node")].find((each) => each.querySelector(".wb-title")?.textContent === "Number")!.dataset["node"]!);
  listen("a box pressed that cannot read it");
  tapDot(next, "keep", "table");
  choose("o");
  listen("a box pressed that reads it already");
  click("Open another");
  [...bench.querySelectorAll<HTMLElement>(".wb-examples button")].find((button) => button.querySelector("strong")?.textContent === "Alone")!.click();
  await settle();
  listen("another opened, which paints nothing");
  click("Full screen");
  listen("the whole window");
  click("New:");
  listen("where the data comes from, asked");
  [...bench.querySelectorAll<HTMLElement>(".wb-new li button")].find((button) => button.querySelector("strong")?.textContent === "Nights")!.click();
  await settle();
  await settle();
  listen("a blueprint of the reader's own begun, with its picture");
  click("Open another");
  listen("the reader's own among the blueprints");
  bench.querySelector<HTMLElement>(".wb-yours .wb-yours-rename")!.click();
  listen("one of the reader's own renamed where it stands");
  bench.querySelector(".wb-yours input")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  bench.querySelector<HTMLElement>(".wb-yours .wb-throw")!.click();
  listen("asked again before one of the reader's own is thrown away");
  bench.querySelector<HTMLElement>(".wb-yours .wb-throw-yes")!.click();
  await settle();
  listen("one of the reader's own thrown away");
  // Left where it was, the one that paints nothing open, as the address says for the hands that come next.
  click("Open another");
  [...bench.querySelectorAll<HTMLElement>(".wb-examples button")].find((button) => button.querySelector("strong")?.textContent === "Alone")!.click();

  return heard;
}

/** What the workbench says to fingers, which scroll the page over a canvas in it: on the page, on an empty canvas, and on the whole window, there of a dot tapped, and of the menu of kinds, which holds the keyboard. */
async function heardUnderFingers(isOn: (flag: string) => boolean): Promise<(readonly [string, string])[]> {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", media: query }));
  const { bench, heard, listen } = mounted(isOn);
  listen("opened under fingers");
  await settle();
  bench.querySelector<HTMLElement>(".wb-work-on")!.click();
  listen("worked on with fingers, on the whole window");
  const canvas = bench.querySelector<HTMLElement>(".wb-canvas")!;
  const finger = { bubbles: true, button: 0, pointerType: "touch", pointerId: 9 } as PointerEventInit;
  // The nights of the blueprint the hands before left open, whatever it is called there.
  const dot = bench.querySelector<HTMLElement>('.wb-node .wb-pin[data-side="output"]')!;
  const view = dot.closest<HTMLElement>(".wb-node")!;
  const at = nodeShapeOf(aKit.kinds.get("nights")).outputs.get("table")!;
  const [dx = 0, dy = 0, zoom = 1] = (/translate\((-?[\d.e-]+)px, (-?[\d.e-]+)px\) scale\(([\d.e-]+)\)/.exec(bench.querySelector<HTMLElement>(".wb-world")!.style.transform) ?? []).slice(1).map(Number);
  const tapped = (target: Element, point: { clientX: number; clientY: number }) => {
    target.dispatchEvent(new Pointer("pointerdown", { ...finger, ...point }));
    canvas.dispatchEvent(new Pointer("pointerup", { ...finger, ...point }));
  };
  tapped(dot, { clientX: dx + (Number.parseFloat(view.style.left) + at.x) * zoom, clientY: dy + (Number.parseFloat(view.style.top) + at.y) * zoom });
  listen("a dot tapped with a finger");
  tapped(canvas, { clientX: dx - 3000, clientY: dy - 3000 });
  bench.querySelector<HTMLElement>(".wb-add")!.click();
  listen("the menu, under fingers");
  document.body.dispatchEvent(new Pointer("pointerdown", { bubbles: true, pointerType: "touch" } as PointerEventInit));
  return heard;
}

/**
 * The time a walk of every hand on the workbench is given: a second alone,
 * and up to four and a half when three checks run at once, as they do when
 * agents commit together, the first walk of a run paying besides for all the
 * workbench's code compiled on the way: near enough the five a test is given
 * by default to refuse commits for being slow rather than wrong. What is left
 * is the workbench's own work, which the walk only asks for: every hand is to
 * go where it goes for every sentence to be heard.
 */
const WALK = 30_000;

/** A text with a line of every sort that cannot be read where what is wrong names the parts of a blueprint: a wire from nothing, no kind, a name that cannot be one, an @ out of place, and a word that is no input. */
const UNREADABLE = "n = nights\nb = bars table: nowhere\n42\nx.y = nights\nm = nights @ 1\no = nights D5";

/**
 * Where the hands reach the workbench's sentences that name a part of a
 * blueprint, and what is heard there, in plain words and in the canvas's:
 * the walk is known to reach each, so that one said there in the canvas's
 * words under the flag is heard.
 */
const REACHED: readonly { readonly at: string; readonly plain: string; readonly canvas: string }[] = [
  { at: "a text that cannot be read typed", plain: "line 2: table takes a table, connected to a box: nowhere names none", canvas: "line 2: table takes a table, wired from a node: nowhere names none" },
  { at: "opened", plain: "Drag a dot to connect it; drop a connection in empty space to add what comes next. ＋ Box, or the space bar, adds a box.", canvas: "Drag a pin to wire it; drop a wire in empty space to add what comes next. ＋ Node, or the space bar, adds a node." },
  { at: "opened", plain: "There is no kind of box called weather.", canvas: "There is no kind of node called weather." },
  { at: "run", plain: "there is no kind of box called weather", canvas: "there is no kind of node called weather" },
  { at: "run", plain: "among the answers: 2001", canvas: "on the board: 2001" },
  { at: "run", plain: "Held back: weather cannot run — there is no kind of box called weather", canvas: "Held back: weather cannot run — there is no kind of node called weather" },
  { at: "Nights chosen", plain: "Put a box in after Nights", canvas: "Put a node in after Nights" },
  { at: "a ＋ on a wire out of Nights pointed at", plain: "Put a box in after Nights", canvas: "Put a node in after Nights" },
  { at: "the menu", plain: "Choose a box, typing to narrow it; Escape closes the menu.", canvas: "Choose a node, typing to narrow it; Escape closes the menu." },
  { at: "a value promoted", plain: "from is among the answers now, as a setting — and in the drawing, beside the box it sets.", canvas: "from is on the board now, as a dial — and on the canvas, beside the node it turns." },
  { at: "a value promoted", plain: "No picture among the answers changed.", canvas: "No picture on the board changed." },
  { at: "its answers pointed at", plain: "This setting sets nothing yet: connect it to a setting. It is lit in the drawing.", canvas: "This dial turns nothing yet: wire it into an input. It is lit on the canvas." },
  { at: "its answers pointed at", plain: "Bar chart comes from the Bar chart box lit in the drawing.", canvas: "Bars comes from the Bars node lit on the canvas." },
  { at: "the way to a step that holds a picture back pointed at", plain: "weather holds Of the weather back: it is the box lit in the drawing.", canvas: "weather holds Of the weather back: it is the node lit on the canvas." },
  { at: "the trend chosen", plain: "Among the answers: for each ten", canvas: "On the board: for each ten" },
  { at: "a number of it taken from what comes next", plain: "Number added, connected to Straight-line trend.", canvas: "Number added, wired from Trend." },
  { at: "how the number is worked out asked", plain: "Number is worked out by Straight-line trend, lit with what it stands on.", canvas: "Number is worked out by Trend, lit with what it stands on." },
  { at: "the way to how the number is worked out pointed at", plain: "Number is worked out by Straight-line trend, the box lit in the drawing.", canvas: "Number is worked out by Trend, the node lit on the canvas." },
  { at: "a filter given another column", plain: "Some years still asks for what From gives, which sets other settings too: change it, or Undo.", canvas: "Some years still asks for what From gives, which turns other inputs too: turn it, or Undo." },
  { at: "dragging n.table.outputs to n.from.inputs", plain: "Not here: a box cannot feed itself.", canvas: "Not here: a node cannot feed itself." },
  { at: "dropped n.table.outputs on n.from.inputs", plain: "Not connected: a box cannot feed itself.", canvas: "Not wired: a node cannot feed itself." },
  { at: "dragging n.table.outputs to w.value.inputs", plain: "Not here: a Setting box is set by hand, and takes no connection.", canvas: "Not here: a dial is turned by hand, and takes no wire." },
  { at: "dragging n.table.outputs to b.table.inputs", plain: "4 connections from table of Nights taken away. Undo brings them back.", canvas: "4 wires out of table of Nights taken away. Undo brings them back." },
  { at: "undone", plain: "Undone: 4 connections taken away. Redo does it again.", canvas: "Undone: 4 wires taken away. Redo does it again." },
  { at: "undone", plain: "Redo: 4 connections taken away (Ctrl+Shift+Z)", canvas: "Redo: 4 wires taken away (Ctrl+Shift+Z)" },
  { at: "done again", plain: "Done again: 4 connections taken away. Undo takes it back.", canvas: "Done again: 4 wires taken away. Undo takes it back." },
  { at: "taken away", plain: "Bar chart taken away, with its connections. Undo brings it back.", canvas: "Bars taken away, with its wires. Undo brings it back." },
  { at: "dragging n.table.outputs to bars.table.inputs", plain: "Let go to connect it to table of Bar chart.", canvas: "Let go to wire it into table of Bars." },
  { at: "dropped n.table.outputs on bars.table.inputs", plain: "Connected: table of Nights to table of Bar chart.", canvas: "Wired: table of Nights into table of Bars." },
  { at: "a wire chosen", plain: "A connection chosen: ＋ on it puts a box in after what it carries; Delete takes it away; or drag its end off the setting it goes into.", canvas: "A wire chosen: ＋ on it puts a node in after what it carries; Delete takes it away; or drag its end off the input it goes into." },
  { at: "a wire chosen", plain: "Put a box in after Nights", canvas: "Put a node in after Nights" },
  { at: "the wire chosen taken away", plain: "The connection to table of Bar chart taken away. Undo brings it back.", canvas: "The wire into table of Bars taken away. Undo brings it back." },
  { at: "dragging n.table.outputs to empty space", plain: "Let go on a dot to connect it, or in empty space to choose what comes next.", canvas: "Let go on a pin to wire it, or in empty space to choose what comes next." },
  { at: "dropped n.table.outputs on empty space", plain: "Choose what comes next, typing to narrow it; Escape lets the connection go.", canvas: "Choose what comes next, typing to narrow it; Escape lets the wire go." },
  { at: "what comes next taken", plain: "Keep some rows added, connected to Nights.", canvas: "Keep rows added, wired from Nights." },
  { at: "a filter put in after the node chosen", plain: "Keep some rows put after Nights: Keep some rows now reads it.", canvas: "Keep rows put after Nights: Keep rows now reads it." },
  { at: "a filter taken out", plain: "Keep some rows taken out: Keep some rows now reads Nights. Undo brings it back.", canvas: "Keep rows taken out: Keep rows now reads Nights. Undo brings it back." },
  { at: "another opened, which paints nothing", plain: "The pictures a blueprint paints come here. Add a box from the shelf called Paint — Bar chart, Line chart, Scatter chart — and connect a table to it.", canvas: "The pictures a blueprint paints come here. Add a node from the shelf called Paint — Bars, Lines, Scatter — and wire a table into it." },
  { at: "a dot pressed", plain: "Now press the box that should read Keep some rows; a press elsewhere, or Escape, lets it go.", canvas: "Now press the node that should read Keep rows; a press elsewhere, or Escape, lets it go." },
  { at: "a box pressed, a step that gives on what it is handed", plain: "The others reads it now. Now press the box that should read The others.", canvas: "The others reads it now. Now press the node that should read The others." },
  { at: "which setting asked", plain: "Which setting of Some years should read Setting?", canvas: "Which input of Some years should read Dial?" },
  { at: "which setting asked", plain: "Choose the setting of Some years that should read it; Escape lets it go.", canvas: "Choose the input of Some years that should read it; Escape lets it go." },
  { at: "which setting asked", plain: "in place of From", canvas: "in place of From" },
  { at: "a box pressed that reads it", plain: "Bar chart's “fitted line” now reads fitted line of Straight-line trend.", canvas: "Bars' “fitted line” now reads fitted line of Trend." },
  { at: "a box pressed that cannot read it", plain: "Not connected: Number cannot take a table.", canvas: "Not wired: Number cannot take a table." },
  { at: "a box pressed that reads it already", plain: "The others' “table” reads Keep some rows already.", canvas: "The others' “table” reads Keep rows already." },
  { at: "a dot tapped with a finger", plain: "Now tap the box that should read Nights; a tap elsewhere lets it go.", canvas: "Now tap the node that should read Nights; a tap elsewhere lets it go." },
  { at: "opened under fingers", plain: "An empty blueprint. Tap ＋ Box to add a box.", canvas: "An empty blueprint. Tap ＋ Node to add a node." },
  { at: "worked on with fingers, on the whole window", plain: "Tap a dot, then a box, to connect them, or drag it for what comes next. Tap ＋ Box to add one.", canvas: "Tap a pin, then a node, to wire them, or drag it for what comes next. Tap ＋ Node to add one." },
  { at: "the menu, under fingers", plain: "Choose a box, tapping the search to narrow it; a tap elsewhere closes the menu.", canvas: "Choose a node, tapping the search to narrow it; a tap elsewhere closes the menu." },
];

afterEach(() => {
  document.body.replaceChildren();
  window.localStorage.clear();
  // An example opened is named in the address, which the next bench would open.
  window.history.replaceState(null, "", window.location.pathname);
  delete document.documentElement.dataset["flags"];
  vi.unstubAllGlobals();
});

describe("the blueprints in plain words", () => {
  it("are asked for by a flag of their own, which a reader chooses: no reader is put in it", () => {
    const [flag] = plainFeature.flags ?? [];
    expect(flag).toMatchObject({ name: "plain" });
    expect(flag?.trial).toBeUndefined();
    expect(wordsOf([plainFeature], () => false)).toBeUndefined();
    expect(wordsOf([plainFeature], isOn)).toBe(plainWords);
    expect(plainWords.plainTitles).toBe(true);
  });

  it("say box, setting and answer where the canvas says node, pin and wire, in every sentence the workbench has", () => {
    const { said, unsampled } = sentencesOf(workbenchSaid.in(plainWords));
    expect(unsampled).toEqual([]);
    expect(said.filter(([, words]) => jargonIn(words)).map(([path, words]) => `${path}: ${words}`)).toEqual([]);
    const plain = workbenchSaid.in(plainWords);
    expect(plain.begin.hand).toBe("Drag a dot to connect it; drop a connection in empty space to add what comes next. ＋ Box, or the space bar, adds a box.");
    expect(plain.bench.add).toBe("＋ Box");
    expect(plain.dialled("place")).toBe("place is among the answers now, as a setting — and in the drawing, beside the box it sets.");
    expect(new Map(plain.help).get("Choose a box")).toMatch(/offered under the drawing.*connected and written\.$/);
    // The first line of the help, which a newcomer reads first: a setting set was said twice over.
    expect(plain.help[0]?.[0]).toBe("Change a setting among the answers");
  });

  it("call every kind of node and everything that flows the site has in words a reader knows", () => {
    const kit = plainKitOf(blueprintKitOf(allFeatures));
    const said = [
      // A sentence's blanks are filled with what a step holds, and only its own words are said as they are.
      ...[...kit.kinds.values()].flatMap((kind) => [kind.title, kind.shelf, kind.summary, (kind.sentence ?? "").replace(/\{[^}]*\}/g, ""), ...kind.inputs.flatMap((pin) => [pin.label, pin.hint ?? ""]), ...kind.outputs.map((pin) => pin.label)].map((words) => [kind.name, words] as const)),
      ...[...kit.types.values()].map((type) => [type.name, type.label] as const),
    ];
    expect(said.filter(([, words]) => jargonIn(words)).map(([name, words]) => `${name}: ${words}`)).toEqual([]);
    expect(["keep", "group", "trend", "bars", "lines", "join", "dial"].map((name) => kit.kinds.get(name)?.title)).toEqual(["Keep some rows", "Group rows", "Straight-line trend", "Bar chart", "Line chart", "Combine two tables", "Setting"]);
    // The bench writes a colon after a title, as it says what a kind does or what a next step adds: a title is read whole before it.
    expect([...kit.kinds.values()].filter((kind) => kind.title.includes(":")).map((kind) => kind.title)).toEqual([]);
  });

  it("give a box's own title its room before the plain name of its kind, which is often longer: the flag's stylesheet meets what the workbench draws, and only under the flag", async () => {
    // Not from import.meta.url: in a page made by jsdom, Vite makes new URL(…, import.meta.url) an address on the page, which node's files refuse.
    const rules = [...readFileSync(join(__dirname, "plain.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{};]+)\{/g)].map((found) => (found[1] ?? "").trim());
    mounted(isOn);
    await settle();
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) expect(document.querySelector(rule), `${rule}, without the flag`).toBeNull();
    document.documentElement.dataset["flags"] = "plain";
    for (const rule of rules) expect(document.querySelector(rule), rule).not.toBeNull();
    expect(document.querySelector(`.wb-node[data-node="k"] .wb-kind`)?.textContent, "a box's kind beside a title of its own").toBe("Keep some rows");
  });

  it("are what the workbench says under the flag, wherever a hand goes on it; the blueprint's own text, and its examples, are the page's", { timeout: WALK }, async () => {
    const heard = [...(await heardAt(isOn)), ...(await heardUnderFingers(isOn))];
    expect([...new Set(heard.filter(([, words]) => jargonIn(words)).map(([what, words]) => `${what}: ${words}`))]).toEqual([]);
    expect(unheard(heard, REACHED.map(({ at, plain }) => [at, plain] as const))).toEqual([]);
  });

  it("are heard only under the flag: the same hands, without it, hear the canvas's own words where they are said", { timeout: WALK }, async () => {
    const heard = [...(await heardAt(() => false)), ...(await heardUnderFingers(() => false))];
    for (const word of ["node", "pin", "wire", "canvas", "dial", "board", "input", "output"]) expect(heard.some(([, words]) => new RegExp(`\\b${word}s?\\b`, "i").test(words)), word).toBe(true);
    expect(unheard(heard, REACHED.map(({ at, canvas }) => [at, canvas] as const))).toEqual([]);
  });
});
