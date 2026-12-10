// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { aKit } from "../../platform/blueprint/aKit";
import { nodeShapeOf } from "../../platform/blueprint/nodeShapeOf";
import { blueprintKitOf } from "../../platform/plugin/blueprintKitOf";
import { wordsOf } from "../../platform/plugin/wordsOf";
import { mountWorkbench } from "../../platform/workbench/browser/mountWorkbench";
import { plainKitOf } from "../../platform/workbench/plainKitOf";
import { workbenchSaid } from "../../platform/workbench/workbenchSaid";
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
  added: [["Bar chart", ["Nights"]], ["Setting", [], "place of Nights"], ["Nights", []]],
  dialled: [["place"]],
  wired: [["table of Nights", "table of Bar chart"]],
  notWired: [["a table cannot go into place, which takes some words"]],
  takenAway: [[["Nights"]], [["Nights", "Bar chart"]]],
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
  "foot.missing": [[["table", "x"]]],
  "foot.unknown": [["weather"]],
  "next.nothingAfter": [["Nights"]],
  "next.take": [["Bar chart"]],
  "next.shown": [["for each ten"]],
  "bench.dialFoot": [["Badalona"]],
  "nodes.promoteLabel": [["place"]],
  "nodes.unknown": [["weather"]],
  "board.empty": [[["Bar chart", "Line chart", "Scatter chart"]]],
  "board.lacks": [[["table"]], [["table", "number"]]],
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
  const named = [root, ...root.querySelectorAll("*")].flatMap((element) => ["title", "aria-label", "placeholder"].map((name) => element.getAttribute(name) ?? ""));
  const shown = [...root.querySelectorAll("*:not(textarea)")].flatMap((element) => [...element.childNodes].filter((child) => child.nodeType === 3).map((child) => child.textContent ?? ""));
  return [...named, ...shown].filter((words) => words.trim() !== "");
}

/** Everything the workbench on a page says, as a hand goes over it: opened, run, a node chosen, every pin pointed at, the menu, the panels, a value put on the board, wires drawn where they cannot go, Undo, a node taken away, a picture added with nothing to paint, the whole window. */
async function heardAt(isOn: (flag: string) => boolean): Promise<(readonly [string, string])[]> {
    const host = document.createElement("div");
    host.className = "app";
    host.dataset["app"] = "blueprint";
    host.dataset["source"] = "## Nights\n# The nights of each year, and a picture of them.\nn = nights @ 0 0\nb = bars table: n @ 400 0\n\n## Alone\n# The nights alone.\nm = nights @ 0 0";
    document.body.append(host);
    mountWorkbench(aKit, isOn, () => undefined, () => wordsOf(allFeatures, isOn))(host);
    const bench = host.querySelector<HTMLElement>(".workbench")!;
    const canvas = bench.querySelector<HTMLElement>(".wb-canvas")!;
    const heard: (readonly [string, string])[] = [];
    const listen = (what: string) => heard.push(...wordsOf_(bench).map((words) => [what, words] as const));
    const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
    const Pointer = (window.PointerEvent ?? MouseEvent) as typeof MouseEvent;
    const pointAt = (element: Element | null | undefined) => element?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    const click = (title: string) => bench.querySelector<HTMLElement>(`button[title^="${title}"]`)!.click();
    const key = (name: string, extra: KeyboardEventInit = {}) => canvas.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...extra }));
    const kindOf = (node: string) => plainKitOf(aKit).kinds.get(bench.querySelector(`.wb-node[data-node="${node}"]`)?.className.includes("wb-role-paint") ? "bars" : bench.querySelector(`.wb-node[data-node="${node}"]`)?.className.includes("wb-role-dial") ? "dial" : "nights");
    const pinAt = (node: string, pin: string, side: "inputs" | "outputs") => {
      const view = bench.querySelector<HTMLElement>(`.wb-node[data-node="${node}"]`)!;
      const at = nodeShapeOf(kindOf(node))[side].get(pin)!;
      return { clientX: Number.parseFloat(view.style.left) + at.x, clientY: Number.parseFloat(view.style.top) + at.y };
    };
    const drag = (from: [string, string, "inputs" | "outputs"], to: [string, string, "inputs" | "outputs"], extra: MouseEventInit = {}) => {
      const [start, end] = [pinAt(...from), pinAt(...to)];
      bench.querySelector(`.wb-node[data-node="${from[0]}"] .wb-pin[data-pin="${from[1]}"][data-side="${from[2].slice(0, -1)}"]`)!.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0, ...start, ...extra }));
      canvas.dispatchEvent(new Pointer("pointermove", { bubbles: true, ...end }));
      listen(`dragging ${from.join(".")} to ${to.join(".")}`);
      canvas.dispatchEvent(new Pointer("pointerup", { bubbles: true, ...end }));
      listen(`dropped ${from.join(".")} on ${to.join(".")}`);
    };
    const choose = (node: string) => {
      const view = bench.querySelector<HTMLElement>(`.wb-node[data-node="${node}"]`)!;
      const at = { clientX: Number.parseFloat(view.style.left) + 20, clientY: Number.parseFloat(view.style.top) + 10 };
      view.querySelector(".wb-head")!.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0, ...at }));
      canvas.dispatchEvent(new Pointer("pointerup", { bubbles: true, ...at }));
    };

    listen("opened");
    await settle();
    listen("run");
    choose("n");
    listen("Nights chosen");
    for (const pin of bench.querySelectorAll(".wb-pin, .wb-head")) {
      pointAt(pin);
      listen("pointed at");
    }
    bench.querySelector<HTMLElement>('.wb-node[data-node="n"] .wb-peek')!.click();
    listen("its table looked at");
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
    bench.querySelector<HTMLElement>('.wb-node[data-node="n"] .wb-promote')!.click();
    await settle();
    listen("a value promoted");
    for (const each of bench.querySelectorAll(".wb-dial, .bp-card")) {
      pointAt(each);
      listen("its answers pointed at");
    }
    const dial = [...bench.querySelectorAll<HTMLElement>(".wb-node.wb-role-dial")].map((view) => view.dataset["node"] ?? "")[0]!;
    drag(["n", "table", "outputs"], ["n", "from", "inputs"]);
    drag(["n", "table", "outputs"], [dial, "value", "inputs"]);
    drag(["n", "table", "outputs"], ["b", "table", "inputs"], { altKey: true });
    key("z", { ctrlKey: true });
    listen("undone");
    key("z", { ctrlKey: true, shiftKey: true });
    listen("done again");
    choose("b");
    key("Delete");
    listen("taken away");
    click("Add a");
    const search = bench.querySelector<HTMLInputElement>(".wb-menu input")!;
    search.value = "chart";
    search.dispatchEvent(new Event("input"));
    search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await settle();
    listen("a picture added with nothing to paint");
    click("Full screen");
    listen("the whole window");

    return heard;
}

afterEach(() => {
  document.body.replaceChildren();
  window.localStorage.clear();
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
    expect(plain.begin.hand).toBe("Drag a dot to connect it; drop a connection in empty space to add what comes next. Double-click the drawing to add a box.");
    expect(plain.bench.add).toBe("＋ Box");
    expect(plain.dialled("place")).toBe("place is among the answers now, as a setting — and in the drawing, beside the box it sets.");
    expect(new Map(plain.help).get("Choose a box")).toMatch(/offered under the drawing.*connected and written\.$/);
  });

  it("call every kind of node and everything that flows the site has in words a reader knows", () => {
    const kit = plainKitOf(blueprintKitOf(allFeatures));
    const said = [
      ...[...kit.kinds.values()].flatMap((kind) => [kind.title, kind.shelf, kind.summary, ...kind.inputs.flatMap((pin) => [pin.label, pin.hint ?? ""]), ...kind.outputs.map((pin) => pin.label)].map((words) => [kind.name, words] as const)),
      ...[...kit.types.values()].map((type) => [type.name, type.label] as const),
    ];
    expect(said.filter(([, words]) => jargonIn(words)).map(([name, words]) => `${name}: ${words}`)).toEqual([]);
    expect(["keep", "group", "trend", "bars", "lines", "join", "dial"].map((name) => kit.kinds.get(name)?.title)).toEqual(["Keep some rows", "Group rows", "Straight-line trend", "Bar chart", "Line chart", "Combine two tables", "Setting"]);
    // The bench writes a colon after a title, as it says what a kind does or what a next step adds: a title is read whole before it.
    expect([...kit.kinds.values()].filter((kind) => kind.title.includes(":")).map((kind) => kind.title)).toEqual([]);
  });

  it("are what the workbench says under the flag, wherever a hand goes on it; the blueprint's own text, and its examples, are the page's", async () => {
    const heard = await heardAt(isOn);
    expect([...new Set(heard.filter(([, words]) => jargonIn(words)).map(([what, words]) => `${what}: ${words}`))]).toEqual([]);
    expect(heard).toContainEqual(["a picture added with nothing to paint", "Connect a table to it."]);
    expect(heard).toContainEqual(["dragging n.table.outputs to n.from.inputs", "Not here: a box cannot feed itself."]);
    expect(heard.map(([, words]) => words)).toContain("Not here: a Setting box is set by hand, and takes no connection.");
    expect(heard.map(([, words]) => words)).toContain("Not connected: a box cannot feed itself.");
    expect(heard).toContainEqual(["a value promoted", "from is among the answers now, as a setting — and in the drawing, beside the box it sets."]);
  });

  it("are heard only under the flag: the same hands, without it, hear the canvas's own words where they are said", async () => {
    const heard = await heardAt(() => false);
    for (const word of ["node", "pin", "wire", "canvas", "dial", "board", "input", "output"]) expect(heard.some(([, words]) => new RegExp(`\\b${word}s?\\b`, "i").test(words)), word).toBe(true);
    expect(heard.map(([, words]) => words)).toContain("Not here: a node cannot feed itself.");
  });
});
