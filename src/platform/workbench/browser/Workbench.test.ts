// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Example } from "../../blueprint/text/examplesOf";
import { kitOf } from "../../blueprint/kitOf";
import { LEGIBLE } from "../../blueprint/layout/LEGIBLE";
import type { NodeKind } from "../../blueprint/NodeKind";
import { NODE } from "../../blueprint/layout/NODE";
import { nodeShapeOf } from "../../blueprint/layout/nodeShapeOf";
import { parseBlueprint } from "../../blueprint/text/parseBlueprint";
import { workbenchSaid } from "../said/workbenchSaid";
import { FilesInBrowser } from "./FilesInBrowser";
import { Workbench, type WorkbenchSetting } from "./Workbench";

const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const Pointer = (window.PointerEvent ?? MouseEvent) as typeof MouseEvent;

const anExample = (text: string, title = "", about = ""): Example => ({ title, slug: title.toLowerCase().replace(/\W+/g, "-"), about, text });

/** A workbench on the page with a blueprint — or several — and what it keeps of each, the reader's own versions it starts with, and what it copies. */
function bench(example: string | readonly Example[], more: Partial<WorkbenchSetting> = {}, left: Readonly<Record<string, string>> = {}) {
  const kept: (string | null)[] = [];
  const opened: Example[] = [];
  const examples = typeof example === "string" ? [anExample(example)] : example;
  const workbench = new Workbench({
    kit: aKit,
    files: new FilesInBrowser(async () => ""),
    examples,
    own: { get: (one) => left[one.title] ?? null, set: (_, text) => kept.push(text) },
    opened: (one) => opened.push(one),
    linkTo: (_, text) => `link:${text}`,
    copy: async () => {},
    ...more,
  });
  document.body.replaceChildren(workbench.element);
  workbench.wake();
  made.push(workbench);
  return { workbench, element: workbench.element, kept, opened };
}

/** Every workbench a test put on the page, taken off it after: one left on the whole window would answer the next test's Escape. */
const made: Workbench[] = [];
/** The browser gone back, or forth, in its history: told once it has, as a page is. */
const travelled = () => new Promise<void>((resolve) => window.addEventListener("popstate", () => setTimeout(resolve, 0), { once: true }));
/** The transform the canvas is drawn with: how far it is moved, and how near. */
const looking = (element: HTMLElement) => {
  const [x = Number.NaN, y = Number.NaN, zoom = Number.NaN] = (/translate\((-?[\d.e-]+)px, (-?[\d.e-]+)px\) scale\(([\d.e-]+)\)/.exec(element.querySelector<HTMLElement>(".wb-world")?.style.transform ?? "") ?? []).slice(1).map(Number);
  return { x, y, zoom };
};
/** The canvas as big as a window gives it: jsdom lays nothing out. */
const sized = (element: HTMLElement, width: number, height: number) => vi.spyOn(element.querySelector(".wb-canvas")!, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, width, height));

/** Where a pin is drawn, on a canvas looked at as it is. */
function pinPoint(element: HTMLElement, node: string, pin: string, side: "inputs" | "outputs") {
  const view = element.querySelector<HTMLElement>(`.wb-node[data-node="${node}"]`)!;
  const [x, y] = [Number.parseFloat(view.style.left), Number.parseFloat(view.style.top)];
  const kind = aKit.kinds.get(view.className.includes("wb-role-paint") ? "bars" : "nights");
  const at = nodeShapeOf(kind)[side].get(pin)!;
  return { clientX: x + at.x, clientY: y + at.y };
}

function press(target: Element, point: { clientX: number; clientY: number }, extra: MouseEventInit = {}) {
  target.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0, ...point, ...extra }));
}
function move(canvas: Element, point: { clientX: number; clientY: number }) {
  canvas.dispatchEvent(new Pointer("pointermove", { bubbles: true, ...point }));
}
function release(canvas: Element, point: { clientX: number; clientY: number }) {
  canvas.dispatchEvent(new Pointer("pointerup", { bubbles: true, ...point }));
}
const key = (element: Element, name: string, extra: KeyboardEventInit = {}) => element.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...extra }));
/** A press as a browser makes one: the pointer comes down, and, unless that is refused, the keyboard goes to the nearest thing around it that can hold it, or nowhere; then the click. */
function pressAsABrowserDoes(target: Element): void {
  target.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0 }));
  if (target.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }))) {
    const holder = target.closest<HTMLElement>("input, button, select, textarea, a[href], [tabindex]");
    if (holder) holder.focus();
    else (document.activeElement as HTMLElement | null)?.blur();
  }
  target.dispatchEvent(new Pointer("pointerup", { bubbles: true, button: 0 }));
  target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}
/** Whether a key pressed there was taken by what heard it, so that the browser does nothing more with it: Tab moves on only if it was not. */
const taken = (element: Element, name: string, extra: KeyboardEventInit = {}) => !key(element, name, extra);
/** A node chosen as a hand chooses it: its title pressed and let go, where the canvas has it. */
function chooseNode(element: HTMLElement, node: string): void {
  const view = element.querySelector<HTMLElement>(`.wb-node[data-node="${node}"]`)!;
  const at = { clientX: Number.parseFloat(view.style.left) + 20, clientY: Number.parseFloat(view.style.top) + 10 };
  press(view.querySelector(".wb-head")!, at);
  release(element.querySelector(".wb-canvas")!, at);
}
/** The offer of what could come next that begins with these words, taken. */
function offerTaken(element: HTMLElement, words: string): void {
  const offer = [...element.querySelectorAll<HTMLButtonElement>(".wb-next button")].find((button) => button.textContent?.startsWith(words));
  if (!offer) throw new Error(`no offer of ${words}`);
  offer.click();
}
/** The wire into an input, chosen as a hand chooses it: pressed. */
function chooseWire(element: HTMLElement, into: string): void {
  const hit = [...element.querySelectorAll<SVGElement>(".wb-wire-hit")].find((path) => path.dataset["to"] === into);
  if (!hit) throw new Error(`no wire into ${into}`);
  hit.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0 }));
  hit.dispatchEvent(new Pointer("pointerup", { bubbles: true, button: 0 }));
}
/** What the line along the top of the canvas says, on its left. */
const status = (element: HTMLElement) => element.querySelector(".wb-status")?.textContent;
/** Whether whatever undoes, or redoes, is there to press. */
const can = (element: HTMLElement, way: "Undo" | "Redo") => !element.querySelector<HTMLButtonElement>(`.wb-bar button[title^="${way}"]`)?.disabled;
/** Whether two nodes drawn on the canvas stand one over the other, by their drawn sizes. */
function overlapping(one: HTMLElement, other: HTMLElement): boolean {
  const box = (view: HTMLElement) => ["left", "top", "width", "height"].map((side) => Number.parseFloat(view.style.getPropertyValue(side)));
  const [[a, b, c, d], [e, f, g, h]] = [box(one), box(other)] as [number[], number[]];
  return a! < e! + g! && e! < a! + c! && b! < f! + h! && f! < b! + d!;
}

afterEach(() => {
  for (const workbench of made.splice(0)) workbench.stop();
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("a blueprint worked on in the page", () => {
  it("stands its nodes on the canvas, and paints its pictures on the board once it has run", async () => {
    const { element } = bench('n = nights\nbars "Nights a year" table: n');
    expect([...element.querySelectorAll(".wb-node")].map((node) => node.getAttribute("data-node"))).toEqual(["n", "bars"]);
    expect(element.querySelectorAll(".wb-wire").length).toBe(1);
    await settle();
    expect(element.querySelector(".wb-board figcaption")?.textContent).toBe("Nights a year");
    expect(element.querySelector(".wb-board .bp-caption")?.textContent).toBe("nights by year, 5 bars");
    expect(element.querySelector('.wb-node[data-node="n"] .wb-foot')?.textContent).toBe("5 rows · year, nights");
  });

  it("runs again when a value is written on a node, and keeps the reader's version", async () => {
    const { element, kept } = bench("n = nights\nbars table: n");
    await settle();
    const from = element.querySelector('.wb-node[data-node="n"] input[type="number"]') as HTMLInputElement;
    from.value = "2010";
    from.dispatchEvent(new Event("change"));
    await settle();
    expect(element.querySelector(".wb-board svg title")?.textContent).toBe("2010: 10 nights");
    expect(kept.at(-1)).toContain("n = nights from: 2010");
  });

  it("keeps every row of a filter given another column on the canvas, offers the column's own values to choose from, and says what it asked before", async () => {
    const { element } = bench('t = your-data text: "year, whole\\n2008, yes\\n2007, yes\\n2009, no"\nwhole = keep "Only the whole years" table: t column: whole is: equals value: yes');
    await settle();
    const control = (name: string) => element.querySelector<HTMLSelectElement>(`.wb-node[data-node="whole"] select[aria-label="${name}"]`)!;
    control("column").value = "year";
    control("column").dispatchEvent(new Event("change"));
    expect(status(element)).toBe("Before: whole equals yes. Now: year is at least 2007, keeping every row. Undo brings it back.");
    await settle();
    expect(element.querySelector('.wb-node[data-node="whole"] .wb-foot')?.textContent).toBe("3 of 3 rows");
    expect([control("is").value, control("value").value, [...control("value").options].map((option) => option.value), control("value").title]).toEqual(["at-least", "2007", ["2007", "2008", "2009"], "from 2007 to 2009, the values of year here"]);
    expect(status(element), "once it has run").toContain("Before: whole equals yes.");
  });

  it("keeps the rows between the two ends of a stretch chosen on the canvas, below zero as above it, whichever end is chosen first", async () => {
    const { element } = bench('t = your-data text: "change\\n5\\n-3\\n0\\n-10\\n12"\nsome = keep table: t column: change is: between');
    await settle();
    const [from, to] = [...element.querySelectorAll<HTMLSelectElement>('.wb-node[data-node="some"] .wb-span select')];
    expect([...(from?.options ?? [])].map((option) => option.textContent)).toEqual(["−10", "−3", "0", "5", "12"]);
    to!.value = "-3";
    to!.dispatchEvent(new Event("change"));
    from!.value = "-10";
    from!.dispatchEvent(new Event("change"));
    await settle();
    expect(element.querySelector('.wb-node[data-node="some"] .wb-foot')?.textContent).toBe("2 of 5 rows");
  });

  it("says where a filter's numbers run, on the line along the top, to whoever points at its value, as the value's title says it", async () => {
    const { element } = bench('t = your-data text: "year\\n2008\\n2007\\n2009"\nsome = keep table: t column: year is: at-least value: 2008');
    await settle();
    const value = element.querySelector('.wb-node[data-node="some"] select[aria-label="value"]')!;
    value.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(element.querySelector(".wb-pointed")?.textContent).toBe("value: from 2007 to 2009, the values of year here.");
    element.querySelector('.wb-node[data-node="some"] select[aria-label="is"]')?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(element.querySelector(".wb-pointed")?.textContent, "an input whose data says nothing more").toBe(`Keep rows: ${aKit.kinds.get("keep")?.summary}`);
  });

  it("takes a table the way a reader pastes one into Your own's: a press on the table there chooses all of it, so that the paste takes its place, and so does one after the reader went elsewhere, nothing written; Clear empties it, the keyboard left in it, the picture after it saying what it waits for", async () => {
    const { element } = bench('mine = your-data text: "year, value\\n2021, 3\\n2022, 5" @ 0 0\nbars "Your numbers" table: mine @ 400 0');
    await settle();
    const field = element.querySelector<HTMLTextAreaElement>('.wb-node[data-node="mine"] textarea')!;
    pressAsABrowserDoes(field);
    expect([document.activeElement === field, field.selectionStart, field.selectionEnd]).toEqual([true, 0, "year, value\n2021, 3\n2022, 5".length]);
    pressAsABrowserDoes(element.querySelector(".wb-canvas")!);
    field.setSelectionRange(5, 5);
    pressAsABrowserDoes(field);
    expect([document.activeElement === field, field.selectionStart, field.selectionEnd], "pressed again, having gone elsewhere").toEqual([true, 0, "year, value\n2021, 3\n2022, 5".length]);
    [...element.querySelectorAll<HTMLButtonElement>('.wb-node[data-node="mine"] button')].find((button) => button.textContent === "Clear")?.click();
    await settle();
    expect([field.value, document.activeElement === field]).toEqual(["", true]);
    expect(element.querySelector('.wb-node[data-node="mine"] .wb-foot')?.textContent).toBe("paste a table: a first line of names, then a line a row");
    expect(element.querySelector(".wb-board .bp-problem")?.textContent).toBe("Held back: Your numbers cannot run — paste a table: a first line of names, then a line a row Find Your numbers");
  });

  it("keeps on the board the last picture there was, greyed, in place, while a step before it cannot run, and takes a reader to that step, chosen, from the words that say so", async () => {
    const { element } = bench('mine = your-data "Your numbers" text: "year, value\\n2021, 3\\n2022, 5" @ 0 0\nbars "Nights a year" table: mine @ 400 0');
    await settle();
    const bars = element.querySelector(".wb-board .bp-painting svg");
    expect(bars).not.toBeNull();
    [...element.querySelectorAll<HTMLButtonElement>('.wb-node[data-node="mine"] button')].find((button) => button.textContent === "Clear")?.click();
    await settle();
    const card = element.querySelector(".wb-board .bp-card") as HTMLElement;
    expect([card.classList.contains("stale"), element.querySelector(".wb-board .bp-painting svg")]).toEqual([true, bars]);
    expect(card.textContent).not.toContain("Fetching");
    card.querySelector<HTMLButtonElement>(".bp-problem button")?.click();
    expect([...element.querySelectorAll(".wb-node.selected")].map((node) => node.getAttribute("data-node"))).toEqual(["mine"]);
  });

  /** Trend taken out of One season, the board said of Each decade to wire a value into it, and its node's foot to choose where it reads its value from. */
  it("says on the board of a picture that lost what it reads what its node's foot says, and keeps the last picture there was", async () => {
    const { element } = bench('n = nights @ 0 0\nfit = trend table: n y: nights @ 300 0\nreadout "Each decade" value: fit.per-ten @ 600 0');
    await settle();
    chooseNode(element, "fit");
    key(element.querySelector(".wb-canvas")!, "Delete");
    await settle();
    const foot = element.querySelector('.wb-node[data-node="readout"] .wb-foot')?.textContent;
    expect([foot, element.querySelector(".wb-board .bp-problem")?.textContent]).toEqual(["choose where it reads its value from", "choose where it reads its value from"]);
    expect(element.querySelector(".wb-board .bp-card")?.classList.contains("stale")).toBe(true);
  });

  /**
   * Pointing at the way to the step that held a picture back said the step
   * was where the picture came from, and that it came from itself: Trend
   * comes from the Trend node lit on the canvas.
   */
  it("says, while the way to the step that holds a picture back is pointed at, which step that is and which picture it holds back, lit; and of the picture, still, where it comes from", async () => {
    const { element } = bench('mine = your-data "Your numbers" text: "year, value\\n2021, 3\\n2022, 5" @ 0 0\nbars "Nights a year" table: mine @ 400 0');
    await settle();
    [...element.querySelectorAll<HTMLButtonElement>('.wb-node[data-node="mine"] button')].find((button) => button.textContent === "Clear")?.click();
    await settle();
    const lit = () => [...element.querySelectorAll(".wb-node.pointed")].map((node) => node.getAttribute("data-node"));
    element.querySelector(".wb-board .bp-problem button")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect([element.querySelector(".wb-pointed")?.textContent, lit()]).toEqual(["Your numbers holds Nights a year back: it is the node lit on the canvas.", ["mine"]]);
    element.querySelector(".wb-board .bp-card figcaption")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect([element.querySelector(".wb-pointed")?.textContent, lit()]).toEqual(["Nights a year comes from the Bars node lit on the canvas.", ["bars"]]);
    element.querySelector(".wb-board")?.dispatchEvent(new Event("pointerleave"));
    expect([element.querySelector(".wb-pointed")?.textContent, lit()], "once the pointer has gone").toEqual(["", []]);
  });

  it("names, at the foot of every node a node before it holds back, and where an output of one is looked at, that node by its title, however far back it stands", async () => {
    const { element } = bench('mine = your-data "Your numbers" text: "" @ 0 0\nfit = trend table: mine @ 300 0\nreadout "Each decade" value: fit.per-ten @ 600 0');
    await settle();
    const foot = (id: string) => element.querySelector(`.wb-node[data-node="${id}"] .wb-foot`)?.textContent;
    expect([foot("fit"), foot("readout")]).toEqual(["held back by Your numbers", "held back by Your numbers"]);
    element.querySelector<HTMLButtonElement>('.wb-node[data-node="fit"] .wb-peek')?.click();
    expect(element.querySelector(".wb-peek-body")?.textContent).toBe("held back by Your numbers");
  });

  it("wires an output into an input by dragging from one pin to the other", async () => {
    const { element } = bench("n = nights @ 0 0\nbars @ 400 0");
    const canvas = element.querySelector(".wb-canvas")!;
    const out = element.querySelector('.wb-node[data-node="n"] .wb-pin[data-side="output"]')!;
    press(out, pinPoint(element, "n", "table", "outputs"));
    move(canvas, { clientX: 300, clientY: 80 });
    expect(element.querySelector(".wb-wire.dragging")).not.toBeNull();
    release(canvas, pinPoint(element, "bars", "table", "inputs"));
    expect(element.querySelectorAll(".wb-wire").length).toBe(1);
    await settle();
    expect(element.querySelector(".wb-board .bp-painting svg")).not.toBeNull();
  });

  it("lights, while a wire is dragged, every pin it could go into, and dims the rest", () => {
    const { element } = bench("n = nights @ 0 0\nbars @ 400 0\nreadout @ 400 200");
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector('.wb-node[data-node="n"] .wb-pin[data-side="output"]')!, pinPoint(element, "n", "table", "outputs"));
    expect(canvas.classList.contains("wiring")).toBe(true);
    const lit = [...element.querySelectorAll(".wb-pin.fits")].map((pin) => `${pin.closest(".wb-node")?.getAttribute("data-node")}.${pin.getAttribute("data-pin")}`);
    expect(lit).toEqual(["bars.table"]);
    release(canvas, { clientX: 300, clientY: 400 });
    key(element.querySelector(".wb-menu input")!, "Escape");
    expect(canvas.classList.contains("wiring")).toBe(false);
    expect(element.querySelectorAll(".wb-pin.fits").length).toBe(0);
  });

  it("stands a node added from the toolbar where nothing else stands", () => {
    const { element } = bench("n = nights @ 0 0");
    (element.querySelector(".wb-add") as HTMLButtonElement).click();
    (element.querySelector('.wb-menu [data-kind="nights"]') as HTMLElement).click();
    const [first, added] = [...element.querySelectorAll<HTMLElement>(".wb-node")];
    expect(overlapping(first!, added!)).toBe(false);
  });

  it("stands a next step taken a column to the right of what it follows, clear of whatever stands there already", async () => {
    const { element } = bench("n = nights @ 0 0\nthere = nights @ 316 0");
    await settle();
    chooseNode(element, "n");
    offerTaken(element, "Bars of nights");
    const added = element.querySelector<HTMLElement>(".wb-node.selected")!;
    expect(added.style.left).toBe(`${NODE.width + 80}px`);
    expect(overlapping(element.querySelector('.wb-node[data-node="there"]')!, added)).toBe(false);
  });

  it("moves the view for a node added out of sight, no more than it has to, and not at all for one added in sight", async () => {
    const { element } = bench("near = nights @ 100 100\nfar = nights @ 700 100");
    await settle();
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    canvas.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 900, bottom: 600, width: 900, height: 600, toJSON: () => ({}) });
    const world = element.querySelector<HTMLElement>(".wb-world")!;
    const translation = () => (/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(world.style.transform) ?? [0, 0, 0]).slice(1, 3).map(Number);
    chooseNode(element, "near");
    offerTaken(element, "Bars of nights");
    expect(translation(), "in sight").toEqual([0, 0]);
    chooseNode(element, "far");
    offerTaken(element, "Bars of nights");
    const added = element.querySelector<HTMLElement>(".wb-node.selected")!;
    const right = Number.parseFloat(added.style.left) + NODE.width;
    expect(translation(), "out of sight: its right edge brought a margin inside the canvas's").toEqual([900 - 24 - right, 0]);
  });

  /**
   * Seen at a desk: a Sum up put beside A year a row, with the page scrolled
   * so that the canvas ran 13 pixels past the window's top, stood with its
   * title under the line the bench holds there; on a phone, on the whole
   * window, the bench's main part scrolled down to what could come next,
   * a trend stood under the bar. The canvas is moved for what a reader sees.
   */
  it("brings a step put in after a node into the part of the canvas a reader sees: below the line held at the window's top, where the canvas runs past it", async () => {
    vi.stubGlobal("innerHeight", 1000);
    const { element } = bench("n = nights @ 0 0");
    await settle();
    chooseNode(element, "n");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(new DOMRect(0, -13, 1400, 493));
    const line = element.querySelector<HTMLElement>(".wb-signs")!;
    vi.spyOn(line, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1400, 33));
    document.elementFromPoint = (_, y) => (y < 33 ? line.firstElementChild : canvas);
    try {
      offerTaken(element, "Bars of nights");
      const added = element.querySelector<HTMLElement>(".wb-node.selected")!;
      const { y, zoom } = looking(element);
      expect(-13 + y + Number.parseFloat(added.style.top) * zoom, "its top on the window, a margin under the line").toBe(33 + 24);
    } finally {
      Reflect.deleteProperty(document, "elementFromPoint");
    }
  });

  it("refuses, in words, a wire between what cannot meet", () => {
    const { element } = bench("n = nights @ 0 0\nreadout @ 400 0");
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector('.wb-node[data-node="n"] .wb-pin[data-side="output"]')!, pinPoint(element, "n", "table", "outputs"));
    const readout = element.querySelector<HTMLElement>('.wb-node[data-node="readout"]')!;
    const at = nodeShapeOf(aKit.kinds.get("readout")).inputs.get("value")!;
    release(canvas, { clientX: 400 + at.x, clientY: at.y });
    expect(element.querySelectorAll(".wb-wire").length).toBe(0);
    expect(element.querySelector(".wb-status")?.textContent).toBe("Not wired: a table cannot go into value, which takes a number.");
    expect(readout).toBeTruthy();
  });

  it("says why a wire was refused until the next press, however the pointer moves on and whenever the run ends", async () => {
    const { element } = bench("n = nights @ 0 0\nreadout @ 400 0");
    await settle();
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector('.wb-node[data-node="n"] .wb-pin[data-side="output"]')!, pinPoint(element, "n", "table", "outputs"));
    const at = nodeShapeOf(aKit.kinds.get("readout")).inputs.get("value")!;
    move(canvas, { clientX: 400 + at.x, clientY: at.y });
    expect(element.querySelector(".wb-pointed")?.textContent, "while the wire is over the pin").toBe("Not here: a table cannot go into value, which takes a number.");
    release(canvas, { clientX: 400 + at.x, clientY: at.y });
    const refused = "Not wired: a table cannot go into value, which takes a number.";
    expect([status(element), element.querySelector(".wb-pointed")?.textContent]).toEqual([refused, ""]);
    element.querySelector('.wb-node[data-node="n"] .wb-head')?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect([status(element), element.querySelector(".wb-pointed")?.textContent], "the pointer on a node").toEqual([refused, `Nights: ${aKit.kinds.get("nights")?.summary}`]);
    canvas.dispatchEvent(new Event("pointerleave"));
    await settle();
    expect([status(element), element.querySelector(".wb-pointed")?.textContent], "the pointer gone, and a run ended").toEqual([refused, ""]);
    press(canvas, { clientX: 300, clientY: 300 });
    release(canvas, { clientX: 300, clientY: 300 });
    expect([status(element), element.querySelector(".wb-status")?.classList.contains("resting")], "the next press: how to begin, with a hand, said quieter").toEqual([workbenchSaid.begin.hand, true]);
  });

  it("says, of a pin under the pointer, what it is and what dragging it, or pressing it, does, and, once the blueprint has run, what flows along it", async () => {
    const { element } = bench("n = nights @ 0 0");
    const pin = element.querySelector('.wb-node[data-node="n"] .wb-pin[data-side="output"]')!;
    pin.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(element.querySelector(".wb-pointed")?.textContent, "before it has run").toBe("table, a table. Drag it to an input, or into empty space for what comes next; or press it, then a node.");
    await settle();
    pin.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(element.querySelector(".wb-pointed")?.textContent).toBe("table, a table: 5 rows · year, nights. Drag it to an input, or into empty space for what comes next; or press it, then a node.");
  });

  it("says, of an input under the pointer whose kind says how it is written, that too, as a sentence of its own", () => {
    const { element } = bench("bars @ 0 0");
    element.querySelector('.wb-node[data-node="bars"] .wb-pin[data-pin="faded"]')?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    const hint = aKit.kinds.get("bars")?.inputs.find((pin) => pin.name === "faded")?.hint ?? "";
    expect(hint, "the kind says how it is written").not.toBe("");
    expect(element.querySelector(".wb-pointed")?.textContent).toBe(workbenchSaid.pin({ name: "faint unless", type: aKit.types.get("text")?.label ?? "", side: "input", hint }));
  });

  it("keeps what the menu asks for while the pointer goes over the menu, and says what was added from it, wired from what", () => {
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector(".wb-pin[data-side=output]")!, pinPoint(element, "n", "table", "outputs"));
    release(canvas, { clientX: 520, clientY: 300 });
    expect(element.querySelector(".wb-status")?.textContent).toBe("Choose what comes next, typing to narrow it; Escape lets the wire go.");
    const bars = element.querySelector<HTMLElement>('.wb-menu [data-kind="bars"]')!;
    bars.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(element.querySelector(".wb-status")?.textContent, "the pointer over the menu").toBe("Choose what comes next, typing to narrow it; Escape lets the wire go.");
    bars.click();
    expect(element.querySelector(".wb-status")?.textContent).toBe("Bars added, wired from Nights.");
  });

  /**
   * Under fingers the menu holds the keyboard, which a phone shows none of
   * until its search is tapped, and a phone has no Escape: the review of the
   * step that left the keyboard with the menu found the line along the top
   * still telling Marta's thumbs to type, and to press Escape.
   */
  it("says, of the menu of kinds open under fingers, to tap its search to narrow it, and that a tap elsewhere closes it, or lets the wire go: no typing, and no Escape", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", media: query }));
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    const said: string[] = [];
    /** What the line says while the menu is open, the menu then closed by a tap elsewhere. */
    const heard = () => {
      said.push(status(element) ?? "");
      document.body.dispatchEvent(new Pointer("pointerdown", { bubbles: true, pointerType: "touch" } as PointerEventInit));
      expect(element.querySelector(".wb-menu"), "closed by a tap elsewhere").toBeNull();
    };
    (element.querySelector(".wb-add") as HTMLButtonElement).click();
    heard();
    element.querySelector<HTMLButtonElement>(".wb-work-on")!.click();
    (element.querySelector(".wb-add") as HTMLButtonElement).click();
    heard();
    chooseNode(element, "n");
    (element.querySelector(".wb-add") as HTMLButtonElement).click();
    heard();
    press(element.querySelector(".wb-pin[data-side=output]")!, pinPoint(element, "n", "table", "outputs"));
    release(canvas, { clientX: 520, clientY: 300 });
    heard();
    expect(said).toEqual([
      "Choose a node, tapping the search to narrow it; a tap elsewhere closes the menu.",
      "Choose a node, tapping the search to narrow it; a tap elsewhere closes the menu.",
      "Choose what comes after Nights, tapping the search to narrow it; a tap elsewhere closes the menu.",
      "Choose what comes next, tapping the search to narrow it; a tap elsewhere lets the wire go.",
    ]);
  });

  it("offers, for a wire dropped in empty space, what it could go into, and stands the chosen node there, wired", () => {
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector(".wb-pin[data-side=output]")!, pinPoint(element, "n", "table", "outputs"));
    release(canvas, { clientX: 520, clientY: 300 });
    const search = element.querySelector(".wb-menu input") as HTMLInputElement;
    expect(search.placeholder).toBe("What could a table go into?");
    search.value = "scatter";
    search.dispatchEvent(new Event("input"));
    search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    const added = element.querySelector<HTMLElement>('.wb-node[data-node="scatter"]')!;
    expect(added.style.left).toBe("520px");
    expect(element.querySelectorAll(".wb-wire").length).toBe(1);
  });

  it("offers, for a wire pulled out of an input with none, what could feed it, and says the node chosen is wired into it", () => {
    const { element } = bench("bars @ 400 0");
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector('.wb-node[data-node="bars"] .wb-pin[data-side="input"][data-pin="table"]')!, pinPoint(element, "bars", "table", "inputs"));
    release(canvas, { clientX: 100, clientY: 300 });
    (element.querySelector('.wb-menu [data-kind="nights"]') as HTMLElement).click();
    expect([element.querySelectorAll(".wb-wire").length, status(element)]).toEqual([1, "Nights added, wired into table of Bars."]);
  });

  it("lets go of a wire pulled off its input and dropped where nothing is chosen", () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector('.wb-node[data-node="bars"] .wb-pin[data-side="input"]')!, pinPoint(element, "bars", "table", "inputs"));
    release(canvas, { clientX: 300, clientY: 400 });
    key(element.querySelector(".wb-menu input")!, "Escape");
    expect(element.querySelectorAll(".wb-wire").length).toBe(0);
    expect(element.querySelector(".wb-status")?.textContent).toBe("The wire into table of Bars taken away. Undo brings it back.");
  });

  it("says so as well when the menu is put away by a press on the canvas, the way most hands put it away, until the press after it", () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector('.wb-node[data-node="bars"] .wb-pin[data-side="input"]')!, pinPoint(element, "bars", "table", "inputs"));
    release(canvas, { clientX: 300, clientY: 400 });
    press(canvas, { clientX: 700, clientY: 500 });
    release(canvas, { clientX: 700, clientY: 500 });
    expect([element.querySelector(".wb-menu"), element.querySelectorAll(".wb-wire").length, status(element)]).toEqual([null, 0, "The wire into table of Bars taken away. Undo brings it back."]);
    press(canvas, { clientX: 700, clientY: 500 });
    release(canvas, { clientX: 700, clientY: 500 });
    expect(status(element)).toBe(workbenchSaid.begin.hand);
  });

  it("reads Undo aloud each time it is pressed, though it says the same words each time", () => {
    const { element } = bench("n = nights @ 0 0\nm = nights @ 0 300");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    for (const id of ["n", "m"]) {
      chooseNode(element, id);
      key(canvas, "Delete");
    }
    const watching = new MutationObserver(() => {});
    watching.observe(element.querySelector(".wb-status")!, { childList: true, characterData: true, subtree: true });
    const heard = () => watching.takeRecords().length > 0;
    key(canvas, "z", { ctrlKey: true });
    expect([heard(), status(element)?.trim()]).toEqual([true, workbenchSaid.undone("Nights taken out")]);
    key(canvas, "z", { ctrlKey: true });
    expect([heard(), status(element)?.trim(), element.querySelectorAll(".wb-node").length], "the second time").toEqual([true, workbenchSaid.undone("Nights taken out"), 2]);
  });

  it("names on Undo and Redo what each would take back or do again, Tidy by its own name, and says beside Reset whose the blueprint is, in one piece with it, which a bar that wraps never parts", () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 900 900");
    const button = (name: string) => element.querySelector<HTMLButtonElement>(`.wb-bar button[title^="${name}"]`)!;
    const whose = () => element.querySelector(".wb-bar .wb-whose")?.textContent;
    const piece = button("Reset").parentElement!;
    expect([piece.classList.contains("wb-bar"), piece.querySelector(".wb-whose")?.textContent], "Reset, and whose it is, wrapped as one").toEqual([false, "the page's own"]);
    expect([button("Undo").title, whose()]).toEqual(["Undo (Ctrl+Z)", "the page's own"]);
    button("Tidy").click();
    expect([button("Undo").title, button("Undo").getAttribute("aria-label"), whose()]).toEqual(["Undo: Tidy (Ctrl+Z)", "Undo: Tidy (Ctrl+Z)", "yours"]);
    button("Undo").click();
    expect([button("Redo").title, status(element)?.trim(), whose()]).toEqual(["Redo: Tidy (Ctrl+Shift+Z)", "Undone: Tidy. Redo does it again.", "the page's own"]);
  });

  it("wipes what was said before a menu that did nothing, with the press that puts it away", () => {
    const { element } = bench("n = nights @ 0 0\nm = nights @ 0 300");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    chooseNode(element, "n");
    key(canvas, "Delete");
    expect(status(element)).toBe("Nights taken away, with its wires. Undo brings it back.");
    canvas.focus();
    key(canvas, " ");
    press(canvas, { clientX: 700, clientY: 500 });
    release(canvas, { clientX: 700, clientY: 500 });
    expect([element.querySelector(".wb-menu"), status(element)]).toEqual([null, workbenchSaid.begin.hand]);
  });

  it("takes away, with Alt and a click on a pin, the wire into an input, or every wire out of an output, and says so; on a pin with none, takes nothing, keeping nothing for undoing", () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0\nalso = bars table: n @ 400 300");
    const canvas = element.querySelector(".wb-canvas")!;
    const altPress = (node: string, side: "input" | "output") => {
      const at = pinPoint(element, node, "table", side === "input" ? "inputs" : "outputs");
      press(element.querySelector(`.wb-node[data-node="${node}"] .wb-pin[data-side="${side}"]`)!, at, { altKey: true });
      release(canvas, at);
    };
    altPress("bars", "input");
    expect([element.querySelectorAll(".wb-wire").length, status(element)]).toEqual([1, "The wire into table of Bars taken away. Undo brings it back."]);
    altPress("bars", "input");
    key(canvas, "z", { ctrlKey: true });
    expect(element.querySelectorAll(".wb-wire").length, "one Undo brings it back: the click on a pin with no wire kept nothing").toBe(2);
    altPress("n", "output");
    expect([element.querySelectorAll(".wb-wire").length, status(element)]).toEqual([0, "2 wires out of table of Nights taken away. Undo brings them back."]);
  });

  it("moves a wire pulled off its input onto another input, where it then goes alone, and says so", () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0\nscatter = scatter @ 400 300");
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector('.wb-node[data-node="bars"] .wb-pin[data-side="input"]')!, pinPoint(element, "bars", "table", "inputs"));
    const into = pinPoint(element, "scatter", "table", "inputs");
    move(canvas, into);
    expect(element.querySelector(".wb-pointed")?.textContent, "while it is over the input").toBe("Let go to wire it into table of Scatter.");
    release(canvas, into);
    expect([...element.querySelectorAll(".wb-wire-hit")].map((hit) => hit.getAttribute("data-to")?.replace("\u0000", "."))).toEqual(["scatter.table"]);
    expect([element.querySelector(".wb-status")?.textContent, element.querySelector(".wb-pointed")?.textContent]).toEqual(["Wired: table of Nights into table of Scatter.", ""]);
  });

  it("moves a node dragged by its title, as one step to undo", () => {
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector(".wb-head")!, { clientX: 20, clientY: 10 });
    move(canvas, { clientX: 70, clientY: 40 });
    release(canvas, { clientX: 120, clientY: 110 });
    const node = element.querySelector<HTMLElement>(".wb-node")!;
    expect([node.style.left, node.style.top]).toEqual(["100px", "100px"]);
    key(canvas, "z", { ctrlKey: true });
    expect([node.style.left, node.style.top]).toEqual(["0px", "0px"]);
  });

  describe("Undo, after something was typed", () => {
    /** Letters typed into a field one at a time, as a browser tells each, and the field then left, which tells what it holds once more. */
    const typed = (field: HTMLInputElement | HTMLTextAreaElement, ...values: string[]) => {
      field.focus();
      for (const value of values) {
        field.value = value;
        field.dispatchEvent(new Event("input", { bubbles: true }));
      }
    };
    const left = (field: HTMLElement) => {
      field.dispatchEvent(new Event("change", { bubbles: true }));
      field.blur();
    };
    const undo = (element: HTMLElement) => element.querySelector<HTMLButtonElement>('.wb-bar button[title^="Undo"]')!.click();

    it("takes back, at one press, a year typed into a node's field and the field left: the field shows what it held, and the board what it showed", async () => {
      const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
      await settle();
      const field = element.querySelector<HTMLInputElement>('.wb-node[data-node="n"] input[aria-label="from"]')!;
      typed(field, "2", "20", "201", "2015");
      left(field);
      await settle();
      expect(element.querySelector(".wb-node[data-node='n'] .wb-foot")?.textContent).toContain("5 rows");
      undo(element);
      await settle();
      expect([field.value, can(element, "Undo"), can(element, "Redo")]).toEqual(["", false, true]);
    });

    it("takes back, at one press, a table pasted into Your own's field and the field left: the sample is back", async () => {
      const { element } = bench('mine = your-data text: "year, value\\n2021, 3\\n2022, 5" @ 0 0\nbars "Your numbers" table: mine @ 400 0');
      await settle();
      const field = element.querySelector<HTMLTextAreaElement>('.wb-node[data-node="mine"] textarea')!;
      typed(field, "year\tvalue\n2019\t1\n2020\t2");
      left(field);
      undo(element);
      await settle();
      expect([field.value, can(element, "Undo")]).toEqual(["year, value\n2021, 3\n2022, 5", false]);
    });

    it("takes back, with Ctrl+Z in a box of several lines, the line being typed and no more: a table typed by hand into Your own's keeps its lines, whatever is typed after", async () => {
      const { element } = bench('mine = your-data text: "year, value\\n2021, 3\\n2022, 5" @ 0 0\nbars "Your numbers" table: mine @ 400 0');
      await settle();
      const field = element.querySelector<HTMLTextAreaElement>('.wb-node[data-node="mine"] textarea')!;
      /** What a hand types, a letter at a time, as a browser tells each: a line ended is a line break. */
      const typeIn = (words: string) => {
        for (const letter of words) {
          field.value += letter;
          field.dispatchEvent(new InputEvent("input", { inputType: letter === "\n" ? "insertLineBreak" : "insertText", bubbles: true }));
        }
      };
      field.focus();
      field.value = "";
      typeIn("year, value\n2019, 11\n2020, 12\n2021, 13\n2022, 1x");
      await settle();
      expect(taken(field, "z", { ctrlKey: true })).toBe(true);
      await settle();
      expect([field.value, document.activeElement === field, can(element, "Redo")], "the line being typed taken back").toEqual(["year, value\n2019, 11\n2020, 12\n2021, 13\n", true, true]);
      typeIn("2022, 14");
      await settle();
      expect(field.value, "typed after it").toBe("year, value\n2019, 11\n2020, 12\n2021, 13\n2022, 14");
      taken(field, "z", { ctrlKey: true });
      taken(field, "z", { ctrlKey: true });
      expect(field.value, "and a line at a time before it").toBe("year, value\n2019, 11\n2020, 12\n");
    });

    it("takes back what was typed with Ctrl+Z in the field itself, which keeps the keyboard and shows what it held; Ctrl+Shift+Z there brings it back", async () => {
      const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
      await settle();
      const field = element.querySelector<HTMLInputElement>('.wb-node[data-node="n"] input[aria-label="from"]')!;
      typed(field, "2", "20", "201", "2015");
      expect(taken(field, "z", { ctrlKey: true }), "taken from the field's own Undo").toBe(true);
      expect([field.value, document.activeElement === field, can(element, "Undo"), can(element, "Redo")]).toEqual(["", true, false, true]);
      expect(taken(field, "z", { metaKey: true, shiftKey: true })).toBe(true);
      expect([field.value, document.activeElement === field]).toEqual(["2015", true]);
      taken(field, "z", { ctrlKey: true });
      left(field);
      expect([can(element, "Undo"), can(element, "Redo")], "the field left once its typing was undone: nothing done, Redo still there").toEqual([false, true]);
    });
  });

  it("takes away the chosen nodes with Delete, and Ctrl+Z brings them back", () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector('.wb-node[data-node="bars"] .wb-head')!, { clientX: 420, clientY: 10 });
    release(canvas, { clientX: 420, clientY: 10 });
    key(canvas, "Delete");
    expect(element.querySelectorAll(".wb-node").length).toBe(1);
    expect(element.querySelectorAll(".wb-wire").length).toBe(0);
    key(canvas, "z", { metaKey: true });
    expect(element.querySelectorAll(".wb-node").length).toBe(2);
    key(canvas, "z", { metaKey: true, shiftKey: true });
    expect(element.querySelectorAll(".wb-node").length).toBe(1);
  });

  /**
   * What the study of the blueprints found: a step taken away left what read
   * it with nothing, the picture blank and the figure gone, where the reader
   * only wanted it out of the way.
   */
  describe("a node taken out with Delete", () => {
    /** Each node of the blueprint kept as text, by what feeds its table. */
    const readFrom = (text: string | null | undefined) => [...(text ?? "").matchAll(/^(\w+)\b.*?\btable: (\w+)/gm)].map(([, id, from]) => `${id} ← ${from}`);

    it("joins again the chain it stood in: what read it reads what fed it, the line says which reads what, and Ctrl+Z puts it back as it stood", () => {
      const { element, kept } = bench("n = nights @ 0 0\nkeep table: n @ 316 0\nbars table: keep @ 632 0\ntrend table: keep y: nights @ 632 220");
      const canvas = element.querySelector(".wb-canvas")!;
      chooseNode(element, "keep");
      key(canvas, "Delete");
      expect(readFrom(kept.at(-1))).toEqual(["bars ← n", "trend ← n"]);
      expect(element.querySelectorAll(".wb-wire").length).toBe(2);
      expect(status(element)).toBe("Keep rows taken out: Bars and Trend now read Nights. Undo brings it back.");
      key(canvas, "z", { metaKey: true });
      expect([kept.at(-1), element.querySelectorAll(".wb-wire").length]).toEqual([null, 3]);
    });

    /**
     * A phone has no Delete key, and the canvas had no other way to take a
     * node out: the node chosen alone is taken out by a button, which does
     * what Delete does. The review of the one that stood over the node found
     * a finger's reach around it, on the node above, taking the chosen one
     * out: it stands under the canvas, over nothing on it.
     */
    it("and with Take out, under the canvas, on no node, which the node chosen alone has: the chain joined again, said on the line, one Undo bringing it back, the keyboard kept on the bench", () => {
      const { element, kept } = bench("n = nights @ 0 0\nkeep table: n @ 316 0\nbars table: keep @ 632 0");
      const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
      const button = element.querySelector<HTMLButtonElement>(".wb-take-out")!;
      const offered = () => (button.hidden ? null : button.getAttribute("aria-label"));
      expect([offered(), button.closest(".wb-canvas, .wb-node"), button.closest(".wb-stage")], "under the canvas, on no node, with nothing chosen offered for none").toEqual([null, null, element.querySelector(".wb-stage")]);
      chooseNode(element, "keep");
      expect(offered(), "the node chosen alone").toBe("Take out Keep rows");
      key(canvas, "a", { ctrlKey: true });
      expect(offered(), "every node chosen, which Delete takes together").toBeNull();
      key(canvas, "Escape");
      chooseNode(element, "keep");
      pressAsABrowserDoes(button);
      expect([readFrom(kept.at(-1)), status(element), document.activeElement === canvas]).toEqual([["bars ← n"], "Keep rows taken out: Bars now reads Nights. Undo brings it back.", true]);
      element.querySelector<HTMLButtonElement>('.wb-bar button[title^="Undo"]')!.click();
      expect([kept.at(-1), element.querySelectorAll(".wb-wire").length], "one Undo").toEqual([null, 2]);
    });

    /**
     * What the review of Take out found on a phone: in the page, where
     * fingers scroll the canvas rather than work on it, a tap on the number
     * chose Trend, and Take out, offered for it, took a tap, and Trend out.
     * Under fingers it is offered only on the whole window, as the ＋ on a
     * wire is.
     */
    it("is offered under fingers only on the whole window, where they work on the blueprint, with Rename: in the page, a node chosen from the board, by its number or by How is this worked out?, is shown, not offered to be renamed or taken out", async () => {
      vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", media: query }));
      const { element } = bench('n = nights @ 0 0\ntrend table: n y: nights @ 316 0\nreadout "Each decade" value: trend.per-ten @ 632 0');
      await settle();
      const shown = () => [element.querySelector(".wb-node.selected")?.getAttribute("data-node"), ...[...element.querySelectorAll<HTMLButtonElement>(".wb-rename-it, .wb-take-out")].flatMap((button) => (button.hidden ? [] : [button.getAttribute("aria-label")]))];
      element.querySelector('.bp-card[data-key="card:readout"] .bp-readout .value')!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      expect(shown(), "its number pressed").toEqual(["trend"]);
      element.querySelector<HTMLButtonElement>('.bp-card[data-key="card:readout"] .wb-how')!.click();
      expect(shown(), "How is this worked out? pressed").toEqual(["trend"]);
      element.querySelector<HTMLButtonElement>(".wb-work-on")!.click();
      expect(shown(), "on the whole window").toEqual(["trend", "Rename Trend", "Take out Trend"]);
      const back = travelled();
      element.querySelector<HTMLButtonElement>(".wb-back")!.click();
      await back;
      expect(shown(), "back in the page, Trend still chosen").toEqual(["trend"]);
    });

    /**
     * Under fingers ✎ stood on the node chosen, pressed as far around it as a
     * fingertip covers, which rose over the node's top: on a phone, over the
     * foot of the node above, as Station stands over Kind of day. A finger
     * renames the node chosen from under the canvas, as it takes it out.
     */
    it("renames the node chosen from under the canvas too, where it is written: its title made writable where it stands, the keyboard in it, and Enter names it", () => {
      const { element } = bench("n = nights @ 0 0\nbars table: n @ 316 0");
      chooseNode(element, "bars");
      const rename = element.querySelector<HTMLButtonElement>(".wb-rename-it")!;
      expect([rename.hidden, rename.closest(".wb-canvas, .wb-node")], "under the canvas, on no node").toEqual([false, null]);
      pressAsABrowserDoes(rename);
      const title = element.querySelector<HTMLElement>('.wb-node[data-node="bars"] .wb-title')!;
      expect([title.getAttribute("contenteditable"), document.activeElement === title]).toEqual(["true", true]);
      title.textContent = "Nights a year";
      key(title, "Enter");
      expect([element.querySelector('.wb-node[data-node="bars"] .wb-title')?.textContent, document.activeElement === rename], "named, and the keyboard back where it was").toEqual(["Nights a year", true]);
    });

    it("takes away what stood in no chain, with its wires, and says so as before", () => {
      const { element, kept } = bench("n = nights @ 0 0\nkeep table: n @ 316 0\nbars table: keep @ 632 0");
      chooseNode(element, "n");
      key(element.querySelector(".wb-canvas")!, "Delete");
      expect([readFrom(kept.at(-1)), status(element)]).toEqual([["bars ← keep"], "Nights taken away, with its wires. Undo brings it back."]);
    });

    /**
     * What the review of Delete found in One season: the filter of the season
     * taken out, its Season dial stayed on the board, turning nothing, over a
     * chart that now drew every month.
     */
    it("takes with it a dial that turned nothing else, which the board no longer shows, and says so; Ctrl+Z brings both back", async () => {
      const dials = (element: HTMLElement) => [...element.querySelectorAll(".wb-board .wb-dial-name")].map((name) => name.textContent);
      const { element, kept } = bench('from = dial "From" value: 2002 @ -400 0\nn = nights @ 0 0\nkeep table: n column: year is: at-least value: from @ 316 0\nbars table: keep @ 632 0');
      await settle();
      expect(dials(element)).toEqual(["From"]);
      const canvas = element.querySelector(".wb-canvas")!;
      chooseNode(element, "keep");
      key(canvas, "Delete");
      expect(status(element)).toBe("Keep rows taken out: Bars now reads Nights; From, which turned nothing else, went with it. Undo brings them back.");
      expect([readFrom(kept.at(-1)), element.querySelector('.wb-node[data-node="from"]')]).toEqual([["bars ← n"], null]);
      await settle();
      expect(dials(element)).toEqual([]);
      key(canvas, "z", { metaKey: true });
      await settle();
      expect([kept.at(-1), dials(element)]).toEqual([null, ["From"]]);
      const away = bench('place = dial "Station" value: X4 @ -400 0\nn = nights place: place @ 0 0\nbars table: n @ 400 0').element;
      chooseNode(away, "n");
      key(away.querySelector(".wb-canvas")!, "Delete");
      expect(status(away), "a source taken away, with the dial that turned it").toBe("Nights taken away, with its wires, and Station, which turned nothing else. Undo brings them back.");
    });
  });

  it("puts an input on the board as a dial, which turns it", async () => {
    const { element } = bench("n = nights @ 400 0\nbars table: n @ 800 0");
    await settle();
    (element.querySelector('.wb-node[data-node="n"] .wb-promote') as HTMLButtonElement).click();
    const said = "from is on the board now, as a dial — and on the canvas, beside the node it turns.";
    expect(element.querySelector(".wb-status")?.textContent).toBe(said);
    await settle();
    expect(element.querySelector(".wb-status")?.textContent, "still, once the blueprint has run").toBe(said);
    const dial = element.querySelector<HTMLElement>('.wb-node[data-node="from"]')!;
    expect(dial.style.left).toBe(`${400 - NODE.dial - 48}px`);
    expect(Number.parseFloat(dial.style.top) + NODE.header + NODE.row / 2).toBe(nodeShapeOf(aKit.kinds.get("nights")).inputs.get("from")!.y);
    await settle();
    const slider = element.querySelector(".wb-board .wb-dial input[type=range]") as HTMLInputElement;
    expect(element.querySelector(".wb-dial-name")?.textContent).toBe("from");
    slider.value = "2020";
    slider.dispatchEvent(new Event("change"));
    await settle();
    expect(element.querySelector(".wb-board svg title")?.textContent).toBe("2020: 10 nights");
  });

  /**
   * Marta's two taps on the canvas, on her phone, opened the menu of what to
   * add, which handed its search the keyboard, and the phone's rose over
   * the canvas she was trying to read. The menu opens from ＋ Node, the
   * space bar, a ＋ on a wire, or a wire let go in empty space.
   */
  it("comes nearer where a double click lands, the point of the blueprint under it staying there, and opens no menu, on an empty blueprint either; nor does a right click, which a finger held down says too", () => {
    for (const text of ["n = nights @ 300 0", ""]) {
      const { workbench, element } = bench(text);
      sized(element, 900, 600);
      workbench.placed();
      const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
      const before = looking(element);
      /** The point of the blueprint under the pointer, to a thousandth of a pixel. */
      const under = (at: { x: number; y: number; zoom: number }) => [(100 - at.x) / at.zoom, (60 - at.y) / at.zoom].map((value) => Math.round(value * 1000) / 1000);
      canvas.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true, clientX: 100, clientY: 60 }));
      expect([looking(element).zoom > before.zoom, under(looking(element)), element.querySelector(".wb-menu")], text || "empty").toEqual([true, under(before), null]);
      canvas.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 100, clientY: 60 }));
      expect(element.querySelector(".wb-menu"), "a right click").toBeNull();
    }
  });

  it("comes nearer where a finger taps twice, in the page and on the whole window, on a node's title too, which it leaves as it is: nothing takes the keyboard, which would raise a phone's over the canvas", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", media: query }));
    const { workbench, element } = bench("n = nights @ 0 0");
    sized(element, 360, 480);
    workbench.placed();
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    const title = () => element.querySelector<HTMLElement>('.wb-node[data-node="n"] .wb-title')!;
    const at = { clientX: Number.parseFloat(title().closest<HTMLElement>(".wb-node")!.style.left) + 20, clientY: Number.parseFloat(title().closest<HTMLElement>(".wb-node")!.style.top) + 10 };
    /** Two taps, as a browser says them: on the whole window the canvas took the finger, and hears the rest, the double click too. */
    const tappedTwice = () => {
      const heard = element.classList.contains("full") ? canvas : title();
      for (const _ of [1, 2]) {
        title().dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0, pointerType: "touch", pointerId: 7, ...at } as PointerEventInit));
        heard.dispatchEvent(new Pointer("pointerup", { bubbles: true, button: 0, pointerType: "touch", pointerId: 7, ...at } as PointerEventInit));
      }
      heard.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true, ...at }));
    };
    const keyboard = () => document.activeElement?.matches("input, textarea, select, [contenteditable]") ?? false;
    for (const where of ["in the page", "on the whole window"]) {
      if (where === "on the whole window") element.querySelector<HTMLButtonElement>(".wb-work-on")!.click();
      const before = looking(element).zoom;
      tappedTwice();
      expect([looking(element).zoom > before, title().getAttribute("contenteditable"), element.querySelector(".wb-menu"), keyboard()], where).toEqual([true, null, null, false]);
    }
  });

  /**
   * Under fingers every dot, which a finger taps to hold, and Marta found 2.8
   * pixels across, reaches as far around it as a fingertip, however near the
   * canvas is looked at: a reach the stylesheet draws nowhere, sized by the
   * zoom the canvas is drawn at, as the bench writes it on the canvas. Nothing
   * else on the canvas does: ✎, which the review of that step measured 7.4
   * pixels across on a phone, reached over the node's top, onto the foot of
   * the node above; a finger renames the node chosen, and takes it out,
   * from under the canvas, where every button is a fingertip tall.
   */
  it("gives every dot a reach as big as a fingertip under fingers, however near the canvas is looked at, and nothing else on the canvas: what the stylesheet sizes so meets the dots alone, by the zoom the canvas is drawn at; ✎ is not drawn on a node there", () => {
    // Not from import.meta.url: in a page made by jsdom, Vite makes new URL(…, import.meta.url) an address on the page, which node's files refuse.
    const sheet = readFileSync(join(__dirname, "workbench.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const coarse = [...sheet.matchAll(/@media \(pointer: coarse\) \{([\s\S]*?)\n\}/g)].map(([, rules = ""]) => rules).join("\n");
    /** What is given a fingertip's reach: sized by the canvas's zoom, to stand 44 pixels across on the screen whatever it is. */
    const reaching = [...coarse.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, , body = ""]) => /44px \/ var\(--wb-zoom/.test(body)).map(([, selector = ""]) => selector.trim().replace(/::(?:before|after)$/, ""));
    const { workbench, element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
    sized(element, 360, 480);
    workbench.placed();
    // On the site's page, as every bench stands, whose stylesheet names it so.
    const page = document.createElement("div");
    page.className = "app";
    element.replaceWith(page);
    page.append(element);
    chooseNode(element, "n");
    const reached = reaching.flatMap((selector) => [...document.querySelectorAll(selector)]);
    expect(new Set(reached)).toEqual(new Set(element.querySelectorAll(".wb-pin")));
    expect(reached.length, "each once").toBe(element.querySelectorAll(".wb-pin").length);
    expect(Number(element.querySelector<HTMLElement>(".wb-canvas")!.style.getPropertyValue("--wb-zoom")), "the zoom it is sized by").toBe(looking(element).zoom);
    const pen = element.querySelector('.wb-node[data-node="n"] .wb-rename')!;
    const hidden = [...coarse.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selector = "", body = ""]) => /display:\s*none;/.test(body) && selector.split(/,\s*/).some((each) => pen.matches(each.trim())));
    expect(hidden.length, "✎ on the node chosen, not drawn").toBe(1);
  });

  /**
   * The review of Take out, which stood over the node chosen, found the node
   * chosen lifted over the others, so that none drawn after it covered the
   * button: ✎'s reach, which rises over the node's top, then rose over the
   * foot of the node above, and a tap there renamed the node below. The node
   * chosen stands among the others as it is drawn; and Rename and Take out,
   * under the canvas, are as tall as a fingertip under fingers, reaching over
   * nothing.
   */
  it("lifts the node chosen over no other, so that a node drawn after it keeps its own foot from a fingertip's reach out of it; and makes Rename and Take out, under the canvas, a fingertip tall under fingers", () => {
    // Not from import.meta.url: in a page made by jsdom, Vite makes new URL(…, import.meta.url) an address on the page, which node's files refuse.
    const sheet = readFileSync(join(__dirname, "workbench.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const rulesIn = (text: string) => [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector = "", body = ""]) => ({ selectors: selector.trim().split(/,\s*/), body }));
    const coarse = [...sheet.matchAll(/@media \(pointer: coarse\) \{([\s\S]*?)\n\}/g)].map(([, rules = ""]) => rules).join("\n");
    const { element } = bench("n = nights @ 0 0\nm = nights @ 0 200");
    // On the site's page, as every bench stands, whose stylesheet names it so.
    const page = document.createElement("div");
    page.className = "app";
    element.replaceWith(page);
    page.append(element);
    chooseNode(element, "m");
    const chosen = element.querySelector('.wb-node[data-node="m"]')!;
    const meeting = (rules: ReturnType<typeof rulesIn>, found: Element, said: RegExp) => rules.filter((rule) => said.test(rule.body) && rule.selectors.some((selector) => !selector.includes("::") && found.matches(selector)));
    expect(meeting(rulesIn(sheet), chosen, /z-index:/).map((rule) => rule.selectors.join(", ")), "nothing lifts the node chosen").toEqual([]);
    for (const button of element.querySelectorAll<HTMLButtonElement>(".wb-rename-it, .wb-take-out"))
      expect([button.hidden, meeting(rulesIn(coarse), button, /min-height:\s*44px;/).length], `${button.textContent}, offered, a fingertip tall`).toEqual([false, 1]);
  });

  /**
   * What the last edit changed was marked on the canvas by a round mark at
   * a node's corner, the size and the colour of a table's dot on the same
   * edge of the node, and in plain words both were a dot: the review of the
   * mark found that a newcomer could not tell them apart. It says changed,
   * in ink on the paper, and no dot is drawn in ink.
   */
  it("marks a node and a picture the last edit changed with the word changed, in ink on the paper, which no dot is drawn in, and in no dot's round shape", () => {
    // Not from import.meta.url: in a page made by jsdom, Vite makes new URL(…, import.meta.url) an address on the page, which node's files refuse.
    const rules = [...readFileSync(join(__dirname, "workbench.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector = "", body = ""]) => ({ selectors: selector.trim().split(/,\s*/), body }));
    const marks = rules.filter((rule) => rule.selectors.some((selector) => selector.includes(".changed::")));
    expect(marks.map((rule) => rule.selectors)).toEqual([[".app .workbench .wb-node.changed::after", ".app .workbench .wb-cards .bp-card.changed::after"]]);
    const mark = new Map([...(marks[0]?.body ?? "").matchAll(/([a-z-]+):\s*([^;]+);/g)].map(([, property = "", value = ""]) => [property, value.trim()]));
    expect(mark.get("content")).toBe('"changed"');
    const colours = [...mark].filter(([property]) => /^(color|background|border|box-shadow|outline)/.test(property)).flatMap(([, value]) => value.match(/var\(--[a-z-]+\)/g) ?? []);
    expect(new Set(colours)).toEqual(new Set(["var(--ink)", "var(--paper)"]));
    expect(mark.get("border-radius"), "round").not.toBe("50%");
    expect(rules.filter((rule) => rule.selectors.some((selector) => selector.includes(".wb-pin")) && rule.body.includes("var(--ink)")).map((rule) => rule.selectors.join(", ")), "a dot drawn in ink").toEqual([]);
  });

  /**
   * A double click in a field chooses a word of what is written there, as
   * anywhere; on a list or a button of a node it is theirs too. The review of
   * the step that made a double click come nearer found nothing holding that,
   * and in a name being written, a double click began the name again,
   * choosing the whole of it, so that the next letter typed wrote over
   * everything the reader had typed.
   */
  it("comes no nearer for a double click on a node's field, its list, its buttons or a name being written there, whether the canvas took the pointer or not; and a name being written is not begun again, the word the double click chose left chosen", () => {
    const { workbench, element } = bench("n = nights @ 0 0");
    sized(element, 900, 600);
    workbench.placed();
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    const node = () => element.querySelector<HTMLElement>('.wb-node[data-node="n"]')!;
    const title = () => node().querySelector<HTMLElement>(".wb-title")!;
    const at = { clientX: 100, clientY: 60 };
    /** Pressed twice, then the double click, said to what was pressed or, where the canvas took the pointer, to the canvas. */
    const doubleClicked = (target: Element, heard: Element) => {
      for (const _ of [1, 2]) {
        press(target, at);
        release(heard, at);
      }
      heard.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true, ...at }));
    };
    const zoom = looking(element).zoom;
    const on = { "its field": 'input[type="number"]', "its list": "select", "◉": ".wb-promote", "✎": ".wb-rename", "an output's name": ".wb-peek" };
    for (const [what, selector] of Object.entries(on))
      for (const heard of ["itself", "the canvas"]) {
        const target = node().querySelector(selector)!;
        doubleClicked(target, heard === "itself" ? target : canvas);
        expect([looking(element).zoom, title().getAttribute("contenteditable")], `${what}, the double click said to ${heard}`).toEqual([zoom, null]);
      }
    node().querySelector<HTMLButtonElement>(".wb-rename")!.click();
    title().textContent = "Weather station";
    for (const heard of ["itself", "the canvas"]) {
      // The browser chooses the word double-clicked as it is pressed the second time, before it says the double click.
      const word = document.createRange();
      word.setStart(title().firstChild!, 8);
      word.setEnd(title().firstChild!, 15);
      document.getSelection()!.removeAllRanges();
      document.getSelection()!.addRange(word);
      doubleClicked(title(), heard === "itself" ? title() : canvas);
      expect([looking(element).zoom, title().getAttribute("contenteditable"), String(document.getSelection())], `a name being written, the double click said to ${heard}`).toEqual([zoom, "true", "station"]);
    }
    key(title(), "Enter");
    expect([title().textContent, element.querySelector('.wb-bar button[title^="Undo"]')?.getAttribute("title")], "renamed once").toEqual(["Weather station", "Undo: Nights renamed Weather station (Ctrl+Z)"]);
  });

  /**
   * Pere, at 150 %, pressed ＋ Node with most of the canvas under the
   * window's foot, and the menu opened where most of it ran past the window,
   * under the site's prompt, which the site holds at the foot of the window.
   */
  it("opens the menu of kinds inside the part of the canvas a reader sees, clear of the site's prompt; where too little of it is seen, it brings the canvas into view first, as little as it must", () => {
    vi.stubGlobal("innerHeight", 1000);
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    let top = 600;
    vi.spyOn(canvas, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, top, 900, 493));
    const prompt = document.createElement("section");
    prompt.append(document.createElement("span"));
    document.body.append(prompt);
    vi.spyOn(prompt, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 920, 1400, 80));
    document.elementFromPoint = (_, y) => (y >= 920 ? prompt.firstElementChild : canvas);
    const brought: ScrollIntoViewOptions[] = [];
    canvas.scrollIntoView = (options) => {
      brought.push(options as ScrollIntoViewOptions);
      top = 1000 - 493;
    };
    /** Where the menu stands on the window, from its top to its foot. */
    const menuOnWindow = () => {
      const menu = element.querySelector<HTMLElement>(".wb-menu")!;
      const from = top + Number.parseFloat(menu.style.top);
      return { from, to: from + Number.parseFloat(menu.style.maxHeight) };
    };
    try {
      (element.querySelector(".wb-add") as HTMLButtonElement).click();
      const { from, to } = menuOnWindow();
      expect([from >= 600, to <= 920, brought], "a third of the canvas under the prompt").toEqual([true, true, []]);
      key(element.querySelector(".wb-menu input")!, "Escape");
      top = 900;
      (element.querySelector(".wb-add") as HTMLButtonElement).click();
      const near = menuOnWindow();
      expect([near.from >= 1000 - 493, near.to <= 920, brought], "the canvas all but under the prompt").toEqual([true, true, [{ block: "nearest", behavior: "instant" }]]);
    } finally {
      Reflect.deleteProperty(document, "elementFromPoint");
    }
  });

  /**
   * What the review of the step that put the menu in the part of the canvas
   * seen found on a phone turned on its side, on the whole window: with the
   * text open over all of the canvas, ＋ Node opened the menu under it, past
   * the window's foot, where it held the keyboard out of sight.
   */
  it("puts away a panel open over the canvas, the text, where it leaves the menu of kinds too little of the canvas to open in, and opens the menu where the panel stood; the keyboard, left in the text by a tap on ＋ Node, goes by ＋ Node, the page not moved to it, to the menu, which gives it back there", () => {
    vi.stubGlobal("innerHeight", 390);
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 44, 844, 346));
    element.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]')!.click();
    const text = element.querySelector<HTMLElement>(".wb-text")!;
    vi.spyOn(text, "getBoundingClientRect").mockReturnValue(new DOMRect(8, 42, 828, 520));
    // The text wherever it is open, over the whole of the canvas; else the canvas.
    document.elementFromPoint = () => (text.isConnected ? text : canvas);
    // A tap on a button leaves the keyboard where it was, as a phone's browser does.
    text.querySelector("textarea")!.focus();
    const focused = vi.spyOn(HTMLElement.prototype, "focus");
    try {
      element.querySelector<HTMLButtonElement>(".wb-add")!.click();
      const menu = element.querySelector<HTMLElement>(".wb-menu")!;
      const from = Number.parseFloat(menu.style.top);
      expect([element.querySelector(".wb-text"), from >= 0 && from + Number.parseFloat(menu.style.maxHeight) <= 346], "the text put away, the menu on the canvas").toEqual([null, true]);
      expect([focused.mock.contexts[0] === element.querySelector(".wb-add"), focused.mock.calls[0], menu.contains(document.activeElement)], "the keyboard").toEqual([true, [{ preventScroll: true }], true]);
    } finally {
      focused.mockRestore();
      Reflect.deleteProperty(document, "elementFromPoint");
    }
  });

  /**
   * What the review of the step that put the menu in the part seen found
   * held by nothing: ＋ Node with the canvas's top past the window's put what
   * it adds a quarter of the way down the whole canvas, out of sight.
   */
  it("puts what ＋ Node adds across the middle of the part of the canvas a reader sees, a quarter of the way down it, where the canvas runs past the window's top", () => {
    vi.stubGlobal("innerHeight", 1000);
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(new DOMRect(0, -300, 900, 900));
    document.elementFromPoint = () => canvas;
    try {
      element.querySelector<HTMLButtonElement>(".wb-add")!.click();
      element.querySelector<HTMLElement>('.wb-menu [data-kind="nights"]')!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      const added = element.querySelector<HTMLElement>(".wb-node.selected")!;
      const { x, y, zoom } = looking(element);
      const on = (at: string, plus: number, from: number) => Math.round((Number.parseFloat(at) + plus) * zoom + from);
      // Seen from 300 of the canvas's pixels down to its foot, 900: a quarter of the way down it is 450.
      expect([added.dataset["node"], on(added.style.left, NODE.width / 2, x), on(added.style.top, NODE.header / 2, y)]).toEqual(["nights", 450, 450]);
    } finally {
      Reflect.deleteProperty(document, "elementFromPoint");
    }
  });

  it("says, in a menu with room beside its list, which of the page's examples a kind is found in", () => {
    const { element } = bench([anExample("n = nights @ 0 0", "Nights"), anExample("m = nights @ 0 0\nbars table: m @ 400 0", "Bars of nights")]);
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    canvas.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 900, bottom: 600, width: 900, height: 600, toJSON: () => ({}) });
    (element.querySelector(".wb-add") as HTMLButtonElement).click();
    const search = element.querySelector(".wb-menu input") as HTMLInputElement;
    search.value = "bars";
    search.dispatchEvent(new Event("input"));
    expect(element.querySelector(".wb-menu")?.classList.contains("side")).toBe(true);
    expect(element.querySelector(".wb-menu-seen")?.textContent).toBe("In the examples: Bars of nights.");
  });

  it("shows what an output gives, its first rows, when its name is pressed, until Escape", async () => {
    const { element } = bench("n = nights @ 0 0");
    await settle();
    (element.querySelector('.wb-node[data-node="n"] .wb-peek') as HTMLButtonElement).click();
    expect(element.querySelector(".wb-peek-panel .bp-peek-said")?.textContent).toBe("a table: 5 rows · year, nights");
    expect(element.querySelectorAll(".wb-peek-panel tbody tr").length).toBe(5);
    element.querySelector(".wb-peek-panel")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(element.querySelector(".wb-peek-panel")).toBeNull();
  });

  it("says what flows along a wire, to whoever points at it: in its title, and on the right of the line along the top", async () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
    await settle();
    expect(element.querySelector(".wb-wire-hit title")?.textContent).toBe("a table: 5 rows · year, nights");
    element.querySelector(".wb-wire-hit")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(element.querySelector(".wb-pointed")?.textContent).toBe("a table: 5 rows · year, nights");
  });

  /**
   * The third task of the study of the blueprints: find the node that works
   * out the change each decade. The board's title, which every reader had to
   * be told could be pressed, took them to the number, and they followed its
   * wire back to the trend; on a phone the canvas was fitted so far off that
   * neither could be read.
   */
  describe("How is this worked out?, asked under a picture of the board", () => {
    const TRACED = 'n = nights @ 0 0\nbars "Nights a year" table: n @ 400 0\nt = trend table: n y: nights @ 400 300\nreadout "Each decade" value: t.per-ten @ 800 300';
    const lit = (element: HTMLElement) => [...element.querySelectorAll<HTMLElement>(".wb-node.lineage")].map((node) => node.dataset["node"]);
    const asked = (element: HTMLElement, picture: string) => element.querySelector<HTMLButtonElement>(`.bp-card[data-key="card:${picture}"] .wb-how`)!;

    it("chooses the node that works out a number, the trend and not the number, in the middle of the view, and says so along the top", async () => {
      const { element } = bench(TRACED);
      await settle();
      sized(element, 600, 400);
      asked(element, "readout").click();
      expect([...element.querySelectorAll<HTMLElement>(".wb-node.selected")].map((node) => node.dataset["node"])).toEqual(["t"]);
      const { x, y, zoom } = looking(element);
      const trend = nodeShapeOf(aKit.kinds.get("trend"));
      expect([Math.round(x + (400 + trend.width / 2) * zoom), Math.round(y + (300 + trend.height / 2) * zoom)], "in the middle of the view").toEqual([300, 200]);
      expect(status(element)).toBe("Each decade is worked out by Trend, lit with what it stands on.");
    });

    it("lights what the picture stands on, on the canvas and on the board, while the rest stands back, for as long as the node it chose is the one chosen", async () => {
      const { element } = bench(TRACED);
      await settle();
      asked(element, "readout").click();
      const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
      expect([canvas.classList.contains("tracing"), lit(element)]).toEqual([true, ["n", "t", "readout"]]);
      expect([...element.querySelectorAll(".wb-wire")].map((wire) => wire.classList.contains("lineage")), "the wire into the bars stands back").toEqual([false, true, true]);
      expect([...element.querySelectorAll<HTMLElement>(".bp-card.traced")].map((card) => card.dataset["key"])).toEqual(["card:readout"]);
      // Turning what it stands on keeps it lit, as the number changes.
      (element.querySelector('.wb-node[data-node="n"] input') as HTMLInputElement).dispatchEvent(new Event("change", { bubbles: true }));
      await settle();
      expect(lit(element)).toEqual(["n", "t", "readout"]);
      press(element.querySelector('.wb-node[data-node="bars"] .wb-head')!, { clientX: 420, clientY: 10 });
      release(canvas, { clientX: 420, clientY: 10 });
      expect([canvas.classList.contains("tracing"), lit(element), element.querySelector(".bp-card.traced")], "another chosen").toEqual([false, [], null]);
    });

    /**
     * What the review of the button found: pointing at it lit the number it
     * stands under, as pointing at the number does, and named the number on
     * the line beside the trend the button had chosen.
     */
    it("lights, while it is pointed at, the node it would choose, and names it beside what was done: the trend for the number, a chart's own for a chart", async () => {
      const { element } = bench(TRACED);
      await settle();
      const pointedAt = () => [[...element.querySelectorAll<HTMLElement>(".wb-node.pointed")].map((node) => node.dataset["node"]), element.querySelector(".wb-pointed")?.textContent];
      asked(element, "readout").dispatchEvent(new Event("pointerover", { bubbles: true }));
      expect(pointedAt()).toEqual([["t"], "Each decade is worked out by Trend, the node lit on the canvas."]);
      asked(element, "readout").click();
      expect([status(element), pointedAt()[1]], "what was done, and what is pointed at, agree").toEqual(["Each decade is worked out by Trend, lit with what it stands on.", "Each decade is worked out by Trend, the node lit on the canvas."]);
      asked(element, "bars").dispatchEvent(new Event("pointerover", { bubbles: true }));
      expect(pointedAt()).toEqual([["bars"], "Nights a year comes from the Bars node lit on the canvas."]);
      element.querySelector(".wb-board")!.dispatchEvent(new Event("pointerleave"));
      expect(pointedAt()).toEqual([[], ""]);
    });

    it("chooses a picture's own node where it draws what it shows, a chart from a table, and lights the table it is drawn from", async () => {
      const { element } = bench(TRACED);
      await settle();
      asked(element, "bars").click();
      expect([...element.querySelectorAll<HTMLElement>(".wb-node.selected")].map((node) => node.dataset["node"])).toEqual(["bars"]);
      expect(lit(element)).toEqual(["n", "bars"]);
      expect(status(element)).toBe("Nights a year is drawn by its own node, lit with what it stands on.");
    });

    /**
     * What the review of the button found: under a number with nothing wired
     * into it, it said the number was drawn by its own node, which draws
     * nothing.
     */
    it("says nothing works a picture out yet where what it shows is given nothing, and chooses its own node, in the middle of the view, to be given it, with nothing lit", async () => {
      const { element } = bench('n = nights @ 0 0\nreadout "Each decade" @ 400 0');
      await settle();
      sized(element, 600, 400);
      asked(element, "readout").dispatchEvent(new Event("pointerover", { bubbles: true }));
      expect(element.querySelector(".wb-pointed")?.textContent, "pointed at").toBe("Each decade comes from the Number node lit on the canvas.");
      asked(element, "readout").click();
      expect([...element.querySelectorAll<HTMLElement>(".wb-node.selected")].map((node) => node.dataset["node"])).toEqual(["readout"]);
      const { x, y, zoom } = looking(element);
      const number = nodeShapeOf(aKit.kinds.get("readout"));
      expect([Math.round(x + (400 + number.width / 2) * zoom), Math.round(y + (0 + number.height / 2) * zoom)], "in the middle of the view").toEqual([300, 200]);
      expect([element.querySelector(".wb-canvas")?.classList.contains("tracing"), lit(element), status(element)]).toEqual([false, [], "Nothing works out Each decade yet: wire something into its node, chosen on the canvas."]);
    });

    /**
     * What the review of the button found: Escape let go of what was lit,
     * and the line went on saying it was lit until another node was chosen.
     */
    it("says it is lit only while it is: what the line said goes with what was lit, by Escape, or by more nodes chosen than the one it chose", async () => {
      const { element } = bench(TRACED);
      await settle();
      const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
      asked(element, "readout").click();
      key(canvas, "Escape");
      expect([canvas.classList.contains("tracing"), status(element)], "Escape").toEqual([false, workbenchSaid.begin.hand]);
      asked(element, "readout").click();
      key(canvas, "a", { ctrlKey: true });
      expect([canvas.classList.contains("tracing"), lit(element), element.querySelectorAll(".wb-node.selected").length, status(element)], "every node chosen, the trend among them").toEqual([false, [], 4, workbenchSaid.begin.hand]);
    });

    it("lets go of what it lit with what it chose, by Escape, by a wire drawn, or by another example opened", async () => {
      const examples = [anExample(TRACED, "Traced"), anExample("m = nights\nbars table: m", "Other")];
      const { element, workbench } = bench(examples);
      await settle();
      const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
      asked(element, "readout").click();
      key(canvas, "Escape");
      expect([canvas.classList.contains("tracing"), lit(element), element.querySelector(".wb-node.selected")]).toEqual([false, [], null]);
      asked(element, "readout").click();
      press(element.querySelector('.wb-node[data-node="n"] .wb-pin[data-side="output"]')!, pinPoint(element, "n", "table", "outputs"));
      expect([canvas.classList.contains("tracing"), lit(element)], "a wire being drawn").toEqual([false, []]);
      release(canvas, pinPoint(element, "n", "table", "outputs"));
      asked(element, "readout").click();
      workbench.open(examples[1]!);
      await settle();
      expect([canvas.classList.contains("tracing"), lit(element)]).toEqual([false, []]);
    });
  });

  /**
   * Where the board takes a reader, the node that works a picture out or the
   * step that holds one back, is to be read there: on a phone a blueprint in
   * the page, or on the whole window, was fitted so far off that a node's
   * title was 3 pixels tall, and Marta's third task ended on a node she
   * could not read. Fit looks from no further than a title can be read
   * now, but a reader may still look from further to see more.
   */
  describe("where the board takes a reader", () => {
    const fitted = (element: HTMLElement) => {
      sized(element, 300, 200);
      (element.querySelector('button[title^="Fit "]') as HTMLButtonElement).click();
      element.querySelector(".wb-canvas")!.dispatchEvent(new WheelEvent("wheel", { deltaY: 400, ctrlKey: true, clientX: 150, clientY: 100, bubbles: true, cancelable: true }));
      expect(looking(element).zoom, "looked at from further than that, to see more").toBeLessThan(LEGIBLE);
    };
    /** Where a node stands in the view: its middle, to a pixel, and how near it is looked at from. */
    const standing = (element: HTMLElement, id: string, kind: string) => {
      const view = element.querySelector<HTMLElement>(`.wb-node[data-node="${id}"]`)!;
      const shape = nodeShapeOf(aKit.kinds.get(kind));
      const { x, y, zoom } = looking(element);
      return [zoom, Math.round(x + (Number.parseFloat(view.style.left) + shape.width / 2) * zoom), Math.round(y + (Number.parseFloat(view.style.top) + shape.height / 2) * zoom)];
    };

    it("looks at the node that works a picture out as near as its title can be read, in the middle of the view", async () => {
      const { element } = bench('n = nights @ 0 0\nbars "Nights a year" table: n @ 400 0\nt = trend table: n y: nights @ 400 300\nreadout "Each decade" value: t.per-ten @ 800 300');
      await settle();
      fitted(element);
      element.querySelector<HTMLButtonElement>('.bp-card[data-key="card:readout"] .wb-how')!.click();
      expect(standing(element, "t", "trend")).toEqual([LEGIBLE, 150, 100]);
    });

    it("looks at the step that holds a picture back as near as its title can be read, in the middle of the view", async () => {
      const { element } = bench('n = nights @ 0 0\nsome = keep table: n column: year is: at-least value: 2004 @ 300 0\nfit = trend table: some y: nights @ 600 0\nreadout "Each decade" value: fit.per-ten @ 900 0');
      await settle();
      fitted(element);
      element.querySelector<HTMLButtonElement>(".bp-problem button")!.click();
      expect(element.querySelector(".wb-node.selected")?.getAttribute("data-node")).toBe("fit");
      expect(standing(element, "fit", "trend")).toEqual([LEGIBLE, 150, 100]);
    });

    it("stays as near as it is where the canvas is looked at nearer than that", async () => {
      const { element } = bench('n = nights @ 0 0\nt = trend table: n y: nights @ 400 300\nreadout "Each decade" value: t.per-ten @ 800 300');
      await settle();
      sized(element, 600, 400);
      const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
      canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: -400, ctrlKey: true, clientX: 300, clientY: 200, bubbles: true, cancelable: true }));
      const near = looking(element).zoom;
      expect(near).toBeGreaterThan(LEGIBLE);
      element.querySelector<HTMLButtonElement>('.bp-card[data-key="card:readout"] .wb-how')!.click();
      expect(standing(element, "t", "trend")).toEqual([near, 300, 200]);
    });

    it("brings the canvas into the window, gliding there only for a reader who did not ask for less motion", async () => {
      const glides: (ScrollBehavior | undefined)[] = [];
      for (const less of [false, true]) {
        vi.stubGlobal("matchMedia", (query: string) => ({ matches: less && query === "(prefers-reduced-motion: reduce)", media: query }));
        const { element } = bench('n = nights\nbars "Nights a year" table: n');
        await settle();
        element.querySelector<HTMLElement>(".wb-canvas")!.scrollIntoView = (how?: boolean | ScrollIntoViewOptions) => void glides.push(typeof how === "object" ? how.behavior : undefined);
        element.querySelector<HTMLButtonElement>(".wb-how")!.click();
      }
      expect(glides).toEqual(["smooth", "auto"]);
    });
  });

  it("offers what could come after the chosen node; a click adds it, wired and written, and offers what could come after that", async () => {
    const { element } = bench("n = nights @ 0 0");
    await settle();
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector('.wb-node[data-node="n"] .wb-head')!, { clientX: 20, clientY: 10 });
    release(canvas, { clientX: 20, clientY: 10 });
    const offered = () => [...element.querySelectorAll<HTMLButtonElement>(".wb-next button")];
    expect(offered().map((button) => button.textContent)).toEqual(["Keep some years…", "Bars of nights, year by year", "Trend of nights", "Summary of nights", "The ten with the most nights", "Show the table"]);
    offered()[2]?.click();
    expect([...element.querySelectorAll(".wb-node")].map((node) => node.getAttribute("data-node"))).toEqual(["n", "trend"]);
    expect(element.querySelectorAll(".wb-wire").length).toBe(1);
    expect(status(element), "named as the canvas names it, and what it is wired from").toBe("Trend added, wired from Nights.");
    await settle();
    expect(offered()[0]?.textContent).toBe("On the board: for each ten");
    offered()[0]?.click();
    expect(status(element)).toBe("Number added, wired from Trend.");
    await settle();
    expect(element.querySelector(".wb-board .bp-readout")).not.toBeNull();
    expect(offered()).toEqual([]);
    expect(element.querySelector(".wb-next")?.textContent, "the row stays, under the canvas, saying so, of the node as the canvas names it").toBe("Next:nothing is offered after Number.");
  });

  /** The review of New found the row saying nothing is offered after a source just begun, whose file was still on its way: the offers came a moment later, unannounced. */
  it("says under the canvas that what could come after a node is offered once its data, on its way, has come; and offers it then", async () => {
    let arrive = (_: string) => {};
    const nights = aKit.kinds.get("nights")!;
    const far: NodeKind = { ...nights, name: "far", title: "Far", run: (values, context) => (context.read("/data/far.json"), nights.run(values, context)) };
    // The second filter is put to a test there is none of: once the data has come it fails, and the step after it waits for nothing that will come.
    const lines = ["f = far @ 0 0", "k = keep table: f @ 400 0", 'x = keep "No such test" table: f is: nonesuch value: 3 @ 0 200', "y = keep table: x @ 400 200"];
    const { element } = bench(lines.join("\n"), { kit: kitOf([...aKit.kinds.values(), far], [...aKit.types.values()]), files: new FilesInBrowser(() => new Promise<string>((resolve) => (arrive = resolve))) });
    await settle();
    chooseNode(element, "f");
    expect([element.querySelector(".wb-next")?.textContent, element.querySelectorAll(".wb-next button").length]).toEqual(["Next:offered once Far's data has come.", 0]);
    chooseNode(element, "k");
    expect(element.querySelector(".wb-next")?.textContent, "of the step after it, by the source whose data it is").toBe("Next:offered once Far's data has come.");
    arrive("");
    await settle();
    expect([...element.querySelectorAll(".wb-next button")].map((button) => button.textContent)[0], "once it has come").toBe("Bars of nights, year by year");
    chooseNode(element, "y");
    expect(element.querySelector(".wb-next")?.textContent, "after a step held back by one that failed, which no data mends").toBe("Next:nothing is offered after Keep rows.");
  });

  /** The review of the row found it cut on a phone, beside Rename and Take out, at offered once Days of a kinc: the words saying the data is on its way were never seen. */
  it("says what it says in the row under the canvas whole, its words wrapping within the row where its offers scroll sideways", async () => {
    // Not from import.meta.url: in a page made by jsdom, Vite makes new URL(…, import.meta.url) an address on the page, which node's files refuse. Selectors parted at the commas between them, not those inside :is().
    const rules = [...readFileSync(join(__dirname, "workbench.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector = "", body = ""]) => ({ selectors: selector.trim().split(/,(?![^(]*\))\s*/), body }));
    const { element } = bench("n = nights @ 0 0\nb = bars table: n @ 300 0");
    // On the site's page, as every bench stands, whose stylesheet names it so.
    const page = document.createElement("div");
    page.className = "app";
    element.replaceWith(page);
    page.append(element);
    await settle();
    chooseNode(element, "b");
    const words = element.querySelector(".wb-next-rest")!;
    const said = (property: string) => rules.filter((rule) => rule.selectors.some((selector) => words.matches(selector))).flatMap((rule) => [...rule.body.matchAll(new RegExp(`${property}:\\s*([^;]+);`, "g"))].map(([, value]) => value?.trim()));
    expect([words.textContent, said("white-space")]).toEqual(["nothing is offered after Bars.", ["normal"]]);
  });

  it("offers first to keep some of the rows of a table, which, taken, keeps every one of them until a value is chosen", async () => {
    const { element } = bench("n = nights @ 0 0");
    await settle();
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector('.wb-node[data-node="n"] .wb-head')!, { clientX: 20, clientY: 10 });
    release(canvas, { clientX: 20, clientY: 10 });
    element.querySelector<HTMLButtonElement>(".wb-next button")?.click();
    expect(status(element)).toBe("Keep rows added, wired from Nights.");
    await settle();
    expect(element.querySelector('.wb-node[data-node="keep"] .wb-foot')?.textContent).toBe("5 of 5 rows");
  });

  /**
   * The fourth task of the study of the blueprints: a filter added after a
   * table stood on its own, keeping rows where no one looked, until it was
   * wired in by hand, and what came after it wired again, with pins 2.8 px
   * wide on a phone.
   */
  describe("a step put in after the node chosen", () => {
    const READ_TWICE = "n = nights @ 0 0\nbars table: n @ 316 0\ntrend table: n y: nights @ 316 220";
    const leftOf = (element: HTMLElement, id: string) => element.querySelector<HTMLElement>(`.wb-node[data-node="${id}"]`)?.style.left;
    /** Each node of the blueprint kept as text, by what feeds its table. */
    const readFrom = (text: string | null | undefined) => [...(text ?? "").matchAll(/^(\w+)\b.*?\btable: (\w+)/gm)].map(([, id, from]) => `${id} ← ${from}`);

    it("goes into the chain from the row of what comes next, where it changes nothing yet: what read it reads the step, which stands between them, the line says so, and one Undo takes it all back", async () => {
      const { element, kept } = bench(READ_TWICE);
      await settle();
      chooseNode(element, "n");
      offerTaken(element, "Keep some years");
      expect(readFrom(kept.at(-1))).toEqual(["bars ← keep", "trend ← keep", "keep ← n"]);
      expect(status(element), "called by the title it stands under").toBe("Keep rows put after Nights: Bars and Trend now read it.");
      expect([leftOf(element, "keep"), leftOf(element, "bars"), leftOf(element, "trend")], "a column made for it, between what it follows and what reads it").toEqual([`${NODE.width + 80}px`, `${2 * (NODE.width + 80)}px`, `${2 * (NODE.width + 80)}px`]);
      expect([...element.querySelectorAll(".wb-node.selected")].map((node) => node.getAttribute("data-node"))).toEqual(["keep"]);
      element.querySelector<HTMLButtonElement>('.wb-bar button[title^="Undo"]')?.click();
      expect([kept.at(-1), element.querySelector('.wb-node[data-node="keep"]'), leftOf(element, "bars")]).toEqual([null, null, `${NODE.width + 80}px`]);
    });

    it("takes away a look open at what it gives once Undo takes it out, rather than leave a look at nothing", async () => {
      const { element } = bench(READ_TWICE);
      await settle();
      chooseNode(element, "n");
      offerTaken(element, "Keep some years");
      await settle();
      element.querySelector<HTMLButtonElement>('.wb-node[data-node="keep"] .wb-peek')?.click();
      expect(element.querySelector(".wb-peek-panel .bp-peek-said")?.textContent).toMatch(/^a table: /);
      element.querySelector<HTMLButtonElement>('.wb-bar button[title^="Undo"]')?.click();
      await settle();
      expect(element.querySelector(".wb-peek-panel")).toBeNull();
    });

    it("is set beside what it follows where it only looks at it, as a picture does: wired from it, and said so", async () => {
      const { element, kept } = bench(READ_TWICE);
      await settle();
      chooseNode(element, "n");
      offerTaken(element, "Bars of nights");
      expect(readFrom(kept.at(-1))).toEqual(["bars ← n", "trend ← n", "bars ← n"]);
      expect(status(element)).toBe("Bars added, wired from Nights.");
    });

    it("goes in after the one node chosen from the menu ＋ Node opens, which says so while it is open", async () => {
      const { element, kept } = bench(READ_TWICE);
      await settle();
      chooseNode(element, "n");
      (element.querySelector(".wb-add") as HTMLButtonElement).click();
      expect(status(element)).toBe("Choose what comes after Nights, typing to narrow it; Escape closes the menu.");
      const search = element.querySelector(".wb-menu input") as HTMLInputElement;
      search.value = "filter";
      search.dispatchEvent(new Event("input"));
      key(search, "Enter");
      expect(readFrom(kept.at(-1))).toEqual(["bars ← keep", "trend ← keep", "keep ← n"]);
      expect(status(element)).toBe("Keep rows put after Nights: Bars and Trend now read it.");
      expect(leftOf(element, "keep")).toBe(`${NODE.width + 80}px`);
    });

    it("stands on its own where it takes nothing the node chosen gives, as ＋ Node adds it with nothing chosen", async () => {
      const { element, kept } = bench(READ_TWICE);
      await settle();
      chooseNode(element, "trend");
      (element.querySelector(".wb-add") as HTMLButtonElement).click();
      expect(status(element)).toBe("Choose what comes after Trend, typing to narrow it; Escape closes the menu.");
      (element.querySelector('.wb-menu [data-kind="keep"]') as HTMLElement).click();
      expect([readFrom(kept.at(-1)), status(element)]).toEqual([["bars ← n", "trend ← n"], "Keep rows added."]);
      expect(kept.at(-1)).toMatch(/^keep @/m);
    });

    /**
     * What the review of the step that goes into the chain found with a dial
     * chosen: the menu said it chose what came after the dial, and its value
     * went into the column of the filter taken, which then kept no row.
     */
    it("is asked for after no node that nothing comes after, a picture, which gives nothing, or a dial, which a hand wires into what it turns, nor after several: the menu says what it says with nothing chosen, and what is taken stands on its own", async () => {
      for (const chosen of [["bars"], ["place"], ["n", "bars"]]) {
        const { element, kept } = bench(`place = dial "Station" value: X4 @ -400 0\n${READ_TWICE.replace("n = nights", "n = nights place: place")}`);
        await settle();
        chooseNode(element, chosen[0]!);
        for (const more of chosen.slice(1)) {
          const view = element.querySelector<HTMLElement>(`.wb-node[data-node="${more}"]`)!;
          const at = { clientX: Number.parseFloat(view.style.left) + 20, clientY: Number.parseFloat(view.style.top) + 10 };
          press(view.querySelector(".wb-head")!, at, { shiftKey: true });
          release(element.querySelector(".wb-canvas")!, at);
        }
        expect(element.querySelectorAll(".wb-node.selected").length, `${chosen}`).toBe(chosen.length);
        (element.querySelector(".wb-add") as HTMLButtonElement).click();
        expect(status(element), `${chosen}`).toBe("Choose a node, typing to narrow it; Escape closes the menu.");
        (element.querySelector('.wb-menu [data-kind="keep"]') as HTMLElement).click();
        expect([status(element), kept.at(-1)?.match(/^keep\b.*$/m)?.[0]], `${chosen}`).toEqual(["Keep rows added.", expect.stringMatching(/^keep @ /)]);
      }
    });

    /** A note is mostly about a picture: the review of the notes found one added with the picture chosen standing wherever the menu was, far from it. */
    it("puts a note, taken with a node chosen, under it, from its left edge, and right after it in the text", async () => {
      const { element, kept } = bench(READ_TWICE);
      await settle();
      chooseNode(element, "bars");
      (element.querySelector(".wb-add") as HTMLButtonElement).click();
      (element.querySelector('.wb-menu [data-kind="note"]') as HTMLElement).click();
      const [bars, note] = ["bars", "note"].map((id) => element.querySelector<HTMLElement>(`.wb-node[data-node="${id}"]`)!);
      expect([note?.style.left, Number.parseFloat(note!.style.top) > Number.parseFloat(bars!.style.top) + Number.parseFloat(bars!.style.height)]).toEqual([bars?.style.left, true]);
      expect(kept.at(-1)?.split("\n").map((line) => line.split(" ")[0])).toEqual(["n", "bars", "note", "trend"]);
    });

  });

  /**
   * What Anna looked for in the fourth task of the study of the blueprints,
   * to keep only the years from 2015 on: a way to drop a new filter onto the
   * wire between two steps. There was none; she copied a filter, dragged it
   * aside, and wired it in and out by hand, in fifteen actions.
   */
  describe("a ＋ on a wire", () => {
    const CHAIN = 'place = dial "Station" value: X4 @ -400 0\nn = nights place: place @ 0 0\nbars table: n @ 316 0\ntrend table: n y: nights @ 316 220\nreadout "Each decade" value: trend.per-ten @ 632 220';
    /** Each node of the blueprint kept as text, by what feeds its table. */
    const readFrom = (text: string | null | undefined) => [...(text ?? "").matchAll(/^(\w+)\b.*?\btable: (\w+)/gm)].map(([, id, from]) => `${id} ← ${from}`);
    /** The ＋s on the canvas, by what each says it puts in where. */
    const plusesSaid = (element: HTMLElement) => [...element.querySelectorAll<HTMLButtonElement>(".wb-plus")].map((plus) => plus.getAttribute("aria-label"));
    /** The ＋ on the wire into an input, as the wire is found. */
    const plusInto = (element: HTMLElement, into: string) => {
      const plus = [...element.querySelectorAll<HTMLButtonElement>(".wb-plus")].find((each) => each.dataset["to"] === into);
      if (!plus) throw new Error(`no ＋ on the wire into ${into}`);
      return plus;
    };
    /** The wire into an input, where a pointer finds it. */
    const hit = (element: HTMLElement, into: string) => [...element.querySelectorAll<SVGElement>(".wb-wire-hit")].find((path) => path.dataset["to"] === into)!;
    /** A pointer, or a finger, come over something on the canvas. */
    const over = (target: Element, pointerType = "mouse") => target.dispatchEvent(new Pointer("pointerover", { bubbles: true, pointerType } as PointerEventInit));
    /** Words typed into the search of the menu open, and Enter, which takes what is found first. */
    function typed(element: HTMLElement, words: string): void {
      const search = element.querySelector(".wb-menu input") as HTMLInputElement;
      search.value = words;
      search.dispatchEvent(new Event("input"));
      key(search, "Enter");
    }

    it("stands halfway along every wire out of the one node chosen, named for what it puts in where; none on the wires into it, nor out of a dial, nor once nothing is chosen", async () => {
      const { element } = bench(CHAIN);
      await settle();
      expect(plusesSaid(element)).toEqual([]);
      chooseNode(element, "n");
      expect(plusesSaid(element)).toEqual(["Put a node in after Nights", "Put a node in after Nights"]);
      const plus = element.querySelector<HTMLElement>(".wb-plus")!;
      const from = { x: NODE.width, y: nodeShapeOf(aKit.kinds.get("nights")).outputs.get("table")!.y };
      const to = { x: 316, y: nodeShapeOf(aKit.kinds.get("bars")).inputs.get("table")!.y };
      expect([plus.style.getPropertyValue("--at-x"), plus.style.getPropertyValue("--at-y")].map(Number)).toEqual([(from.x + to.x) / 2, (from.y + to.y) / 2]);
      expect(plus.textContent).toBe("＋");
      chooseNode(element, "place");
      expect(plusesSaid(element), "a dial, which a hand wires into what it turns").toEqual([]);
      chooseNode(element, "trend");
      expect(plusesSaid(element), "after a node that gives several things, through which").toEqual(["Put a node in after Trend, from its output for each ten"]);
      const canvas = element.querySelector(".wb-canvas")!;
      press(canvas, { clientX: 1200, clientY: 900 });
      release(canvas, { clientX: 1200, clientY: 900 });
      expect(plusesSaid(element)).toEqual([]);
    });

    it("opens where it stands the menu of what takes what the wire carries, saying after what, and puts what is taken in after it: a filter goes into the chain, whatever read the node reading it, as the line says; one Undo takes it back", async () => {
      const { element, kept } = bench(CHAIN);
      await settle();
      chooseNode(element, "n");
      plusInto(element, "trend\u0000table").click();
      expect(status(element)).toBe("Choose what comes after Nights, typing to narrow it; Escape closes the menu.");
      const offered = [...element.querySelectorAll<HTMLElement>(".wb-menu [data-kind]")].map((kind) => kind.dataset["kind"]);
      expect([offered.includes("keep"), offered.includes("bars"), offered.includes("readout"), offered.includes("dial")], "only what takes a table").toEqual([true, true, false, false]);
      typed(element, "filter");
      expect(readFrom(kept.at(-1))).toEqual(["bars ← keep", "trend ← keep", "keep ← n"]);
      expect(status(element)).toBe("Keep rows put after Nights: Bars and Trend now read it.");
      expect(plusesSaid(element), "the step put in, chosen, with a ＋ on each wire out of it").toEqual(["Put a node in after Keep rows", "Put a node in after Keep rows"]);
      element.querySelector<HTMLButtonElement>('.wb-bar button[title^="Undo"]')?.click();
      expect([kept.at(-1), element.querySelector('.wb-node[data-node="keep"]')]).toEqual([null, null]);
    });

    it("sets beside the node what would change an answer at once, wired from the output the wire leaves, of all it gives: what read it reads it as before, as the line says", async () => {
      const { element, kept } = bench(`${CHAIN}\nslope = readout "Each year" value: trend.slope @ 632 420`);
      await settle();
      chooseNode(element, "n");
      plusInto(element, "trend\u0000table").click();
      (element.querySelector('.wb-menu [data-kind="group"]') as HTMLElement).click();
      expect([readFrom(kept.at(-1)), status(element)]).toEqual([["bars ← n", "trend ← n", "group ← n"], "Group added beside Nights, wired from it: nothing reads it yet, and Bars and Trend read Nights as before."]);
      chooseNode(element, "trend");
      plusInto(element, "slope\u0000value").click();
      expect(element.querySelector('.wb-menu [data-kind="keep"]'), "only what takes a number").toBeNull();
      (element.querySelector('.wb-menu [data-kind="readout"]') as HTMLElement).click();
      // The text names a node's first output by the node alone: trend, for its figure for each ten.
      expect([kept.at(-1)?.match(/value: trend\S*/g), status(element)]).toEqual([["value: trend", "value: trend.slope", "value: trend.slope"], "Number added, wired from Trend."]);
    });

    it("stands on the wire under the pointer, saying what it does, and stays a moment once the pointer leaves the wire, and while it is on the ＋, for a hand to reach it; a finger passing over a wire stands none", async () => {
      const { element } = bench(CHAIN);
      await settle();
      vi.useFakeTimers();
      try {
        over(hit(element, "trend\u0000table"));
        expect(plusesSaid(element)).toEqual(["Put a node in after Nights"]);
        over(element.querySelector(".wb-world")!);
        vi.advanceTimersByTime(400);
        over(element.querySelector(".wb-plus")!);
        expect(element.querySelector(".wb-pointed")?.textContent).toBe("Put a node in after Nights");
        vi.advanceTimersByTime(5000);
        expect(plusesSaid(element), "while the pointer is on it").toHaveLength(1);
        over(element.querySelector(".wb-world")!);
        vi.advanceTimersByTime(5000);
        expect(plusesSaid(element)).toEqual([]);
        over(hit(element, "n\u0000place"));
        expect(plusesSaid(element), "a dial's wire").toEqual([]);
        over(hit(element, "bars\u0000table"), "touch");
        expect(plusesSaid(element), "a finger").toEqual([]);
      } finally {
        vi.useRealTimers();
      }
    });

    it("stands on the wire chosen, as a finger chooses it, and the line says what it does", async () => {
      const { element } = bench(CHAIN);
      await settle();
      chooseWire(element, "trend\u0000table");
      expect([plusesSaid(element), status(element)]).toEqual([["Put a node in after Nights"], workbenchSaid.wireChosen]);
    });

    /**
     * What the review of the ＋ found on a phone: in the page, where fingers
     * scroll it rather than work on it, How is this worked out? chose Trend,
     * and the ＋ on its wire took a tap, which opened the menu of kinds over
     * the page.
     */
    it("stands on no wire under fingers in the page, where they scroll it and do not work on it; on the whole window, where they do, as for a hand", async () => {
      vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", media: query }));
      const { element } = bench(CHAIN);
      await settle();
      element.querySelector<HTMLButtonElement>('.bp-card[data-key="card:readout"] .wb-how')!.click();
      expect([element.querySelector(".wb-node.selected")?.getAttribute("data-node"), plusesSaid(element)]).toEqual(["trend", []]);
      element.querySelector<HTMLButtonElement>(".wb-work-on")!.click();
      expect(plusesSaid(element)).toEqual(["Put a node in after Trend, from its output for each ten"]);
      const back = travelled();
      element.querySelector<HTMLButtonElement>(".wb-back")!.click();
      await back;
      expect([element.querySelector(".wb-node.selected")?.getAttribute("data-node"), plusesSaid(element)], "back in the page, Trend still chosen").toEqual(["trend", []]);
    });

    /** What the review of the ＋ found: the wire of the Station dial chosen, the line said ＋ on it puts a node in, and no ＋ stood there. */
    it("stands on no wire out of a dial, chosen, and the line then speaks of none", async () => {
      const { element } = bench(CHAIN);
      await settle();
      chooseWire(element, "n\u0000place");
      expect([plusesSaid(element), status(element)]).toEqual([[], workbenchSaid.dialWireChosen]);
    });

    /**
     * What a finger did on a phone: a tap on a wire at its middle chose it, the
     * ＋ was drawn there under the finger before it lifted, and the click that
     * ended the tap pressed the ＋, opening a menu no one had asked for.
     */
    it("is not pressed by the tap that drew it, choosing its wire under a finger, which hovers over nothing; a press that begins on it, or the keyboard, presses it", async () => {
      const { element } = bench(CHAIN);
      await settle();
      chooseWire(element, "trend\u0000table");
      const plus = plusInto(element, "trend\u0000table");
      plus.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
      expect([element.querySelector(".wb-menu"), status(element)]).toEqual([null, workbenchSaid.wireChosen]);
      pressAsABrowserDoes(plus);
      expect(element.querySelector(".wb-menu"), "a press of its own").not.toBeNull();
      key(element.querySelector(".wb-menu input")!, "Escape");
      plusInto(element, "trend\u0000table").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
      expect(element.querySelector(".wb-menu"), "Enter or the space bar on it, which press it with no pointer").not.toBeNull();
    });

    it("stands none while a node is dragged, and again once it is let go, halfway along the wire where it is drawn now", async () => {
      const { element } = bench(CHAIN);
      await settle();
      chooseNode(element, "n");
      const canvas = element.querySelector(".wb-canvas")!;
      press(element.querySelector('.wb-node[data-node="n"] .wb-head')!, { clientX: 20, clientY: 10 });
      move(canvas, { clientX: 60, clientY: 50 });
      expect(plusesSaid(element)).toEqual([]);
      release(canvas, { clientX: 60, clientY: 50 });
      expect(plusesSaid(element)).toHaveLength(2);
      const plus = element.querySelector<HTMLElement>(".wb-plus")!;
      expect(Number(plus.style.getPropertyValue("--at-x"))).toBe((40 + NODE.width + 316) / 2);
    });
  });

  /** What the readers who tried the blueprints could not see of a filter they had added: it kept its rows where no one looked, and nothing said so. */
  it("draws dashed every node on the way to no answer of the board, and says so at its foot, while there is an answer it could change; a note answers nothing, and is not asked to", async () => {
    const marked = (element: HTMLElement) => [...element.querySelectorAll(".wb-node.no-answer")].map((node) => node.getAttribute("data-node"));
    const aside = bench('n = nights\nbars table: n\nkeep table: n\nsummary table: keep\nnote text: "a remark"').element;
    await settle();
    expect(marked(aside)).toEqual(["keep", "summary"]);
    expect(aside.querySelector('.wb-node[data-node="keep"] .wb-foot')?.textContent).toMatch(/^changes no answer · \d+ of \d+ rows/);
    const feeding = bench("n = nights\nkeep table: n\nbars table: keep").element;
    await settle();
    expect(marked(feeding), "on the way to the picture").toEqual([]);
    const unpainted = bench("n = nights\nkeep table: n").element;
    await settle();
    expect(marked(unpainted), "no answer yet, to change or not").toEqual([]);
  });

  it("finds a kind in the menu ＋ Node opens by the word a reader looks for it by: filter, for Keep rows", () => {
    const { element } = bench("n = nights @ 0 0");
    (element.querySelector(".wb-add") as HTMLButtonElement).click();
    const search = element.querySelector(".wb-menu input") as HTMLInputElement;
    search.value = "filter";
    search.dispatchEvent(new Event("input"));
    expect(element.querySelector(".wb-menu [role=option]")?.getAttribute("data-kind")).toBe("keep");
    key(search, "Enter");
    expect(element.querySelector('.wb-node[data-node="keep"]')).not.toBeNull();
  });

  it("offers a kind on trial only while its flag is on, and runs it either way", async () => {
    const trial: NodeKind = { ...(aKit.kinds.get("bars") as NodeKind), name: "big-bars", title: "Big bars", flag: "recipes" };
    const kit = kitOf([...aKit.kinds.values(), trial], [...aKit.types.values()]);
    let on = false;
    const { element } = bench("n = nights @ 0 0\nbig-bars table: n @ 400 0", { kit, isOn: (flag) => flag === "recipes" && on });
    await settle();
    expect(element.querySelector(".wb-board .bp-painting svg")).not.toBeNull();
    const offered = () => {
      (element.querySelector(".wb-add") as HTMLButtonElement).click();
      const kinds = [...element.querySelectorAll<HTMLElement>(".wb-menu [role=option]")].map((item) => item.dataset["kind"]);
      (element.querySelector(".wb-menu input") as HTMLInputElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      return kinds;
    };
    expect(offered()).not.toContain("big-bars");
    on = true;
    expect(offered()).toContain("big-bars");
  });

  it("is written as text, every node named, and rewritten from text, keeping where the nodes it names stand; one it names anew stands beside what feeds it, the canvas not laid out again", () => {
    const { element } = bench("n = nights @ 40 40\nfar = nights @ 900 600");
    (element.querySelector('button[title^="The blueprint as text"]') as HTMLButtonElement).click();
    const area = element.querySelector(".wb-text textarea") as HTMLTextAreaElement;
    expect(area.value).toBe("n = nights\nfar = nights");
    area.value = "n = nights from: 1999\nshow-table table: n\nfar = nights";
    (element.querySelector(".wb-apply") as HTMLButtonElement).click();
    const at = (id: string) => {
      const node = element.querySelector<HTMLElement>(`.wb-node[data-node="${id}"]`);
      return [node?.style.left, node?.style.top];
    };
    expect([at("n"), at("far")]).toEqual([
      ["40px", "40px"],
      ["900px", "600px"],
    ]);
    expect((element.querySelector('.wb-node[data-node="n"] input[type="number"]') as HTMLInputElement).value).toBe("1999");
    expect(at("show-table")[0], "a column to the right of what feeds it").toBe(`${40 + NODE.width + 80}px`);
  });

  /** The study's change of the method, made in the text: written so, the filter stood under the picture it fed, its wire running back into it. */
  it("stands a step its text writes into a chain in a column of its own, whatever stood after it a column further on, as Next puts one in; one Undo puts every node back", () => {
    const COLUMN = NODE.width + 80;
    const { element } = bench(`n = nights @ 40 40\nb = bars table: n @ ${40 + COLUMN} 40`);
    const at = (id: string) => {
      const node = element.querySelector<HTMLElement>(`.wb-node[data-node="${id}"]`);
      return node ? Number.parseFloat(node.style.left) : null;
    };
    (element.querySelector('button[title^="The blueprint as text"]') as HTMLButtonElement).click();
    (element.querySelector(".wb-text textarea") as HTMLTextAreaElement).value = "n = nights\nsome = keep table: n\nb = bars table: some";
    (element.querySelector(".wb-apply") as HTMLButtonElement).click();
    expect([at("n"), at("some"), at("b")]).toEqual([40, 40 + COLUMN, 40 + 2 * COLUMN]);
    element.querySelector<HTMLButtonElement>('.wb-bar button[title^="Undo"]')?.click();
    expect([at("n"), at("some"), at("b")], "undone").toEqual([40, null, 40 + COLUMN]);
  });

  it("brings a node its text names anew into view once applied, moving the canvas no more than it has to and coming no nearer or further; a blueprint written whole anew it looks at as Fit does", () => {
    const { workbench, element } = bench("n = nights @ 0 0");
    sized(element, 400, 300);
    workbench.placed();
    const applied = (text: string) => {
      (element.querySelector('button[title^="The blueprint as text"]') as HTMLButtonElement).click();
      (element.querySelector(".wb-text textarea") as HTMLTextAreaElement).value = text;
      (element.querySelector(".wb-apply") as HTMLButtonElement).click();
    };
    const before = looking(element);
    applied("n = nights\nshow-table table: n");
    const anew = element.querySelector<HTMLElement>('.wb-node[data-node="show-table"]')!;
    const right = (Number.parseFloat(anew.style.left) + NODE.width) * before.zoom + looking(element).x;
    expect([looking(element).zoom, looking(element).x < before.x, right <= 400], "the node written anew, brought into view").toEqual([before.zoom, true, true]);
    applied("m = nights\nbars table: m\ntrend table: m\nreadout value: trend");
    const written = looking(element);
    (element.querySelector('button[title^="Fit "]') as HTMLButtonElement).click();
    expect(written, "as Fit looks at it").toEqual(looking(element));
  });

  it("takes away a look open at an output the text rewritten no longer has, though its node is still there", async () => {
    const { element } = bench("n = nights @ 40 40");
    await settle();
    element.querySelector<HTMLButtonElement>('.wb-node[data-node="n"] .wb-peek')?.click();
    expect(element.querySelector(".wb-peek-panel .bp-peek-said")?.textContent).toBe("a table: 5 rows · year, nights");
    (element.querySelector('button[title^="The blueprint as text"]') as HTMLButtonElement).click();
    (element.querySelector(".wb-text textarea") as HTMLTextAreaElement).value = "n = bars";
    (element.querySelector(".wb-apply") as HTMLButtonElement).click();
    await settle();
    expect([element.querySelector('.wb-node[data-node="n"]') !== null, element.querySelector(".wb-peek-panel")]).toEqual([true, null]);
  });

  it("starts from the reader's own version when there is one, and goes back to the page's on Reset", () => {
    const { element, kept } = bench("n = nights @ 0 0", {}, { "": "n = nights from: 2015 @ 0 0\nbars table: n @ 400 0" });
    expect(element.querySelectorAll(".wb-node").length).toBe(2);
    expect(element.querySelector(".wb-status")?.textContent).toContain("As you left it");
    (element.querySelector('button[title^="Reset"]') as HTMLButtonElement).click();
    expect(element.querySelectorAll(".wb-node").length).toBe(1);
    expect(kept.at(-1)).toBeNull();
  });

  it("copies a link to the blueprint as it is", async () => {
    const copied: string[] = [];
    const { element } = bench("n = nights @ 0 0", { copy: async (text) => void copied.push(text) });
    (element.querySelector('button[title^="Copy a link"]') as HTMLButtonElement).click();
    await settle();
    expect(copied).toEqual(["link:n = nights @ 0 0"]);
    expect(parseBlueprint("n = nights @ 0 0", aKit).placed).toBe(true);
  });

  it("waits to run until it is near the screen, showing the board the build wrote until it has", async () => {
    const workbench = new Workbench({
      kit: aKit,
      files: new FilesInBrowser(async () => ""),
      examples: [anExample("n = nights\nbars table: n")],
      stillBoard: '<figure class="bp-card">the still</figure>',
      own: { get: () => null, set: () => {} },
      linkTo: String,
      copy: async () => {},
    });
    await settle();
    expect(workbench.element.querySelector(".wb-cards")?.textContent).toBe("the still");
    workbench.wake();
    await settle();
    expect(workbench.element.querySelector(".wb-cards .bp-painting svg")).not.toBeNull();
  });

  it("lights the node a dial of the board turns, and says what it turns", async () => {
    const { element } = bench('where = dial "Place" value: X4 @ 0 0\nn = nights place: where @ 300 0');
    await settle();
    element.querySelector(".wb-board .wb-dial")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(element.querySelector('.wb-node[data-node="where"]')?.classList.contains("pointed")).toBe(true);
    expect(element.querySelector(".wb-pointed")?.textContent).toBe("Place turns place of Nights. It is lit on the canvas.");
    element.querySelector(".wb-board")?.dispatchEvent(new Event("pointerleave"));
    expect(element.querySelector(".wb-pointed")?.textContent, "once the pointer has gone").toBe("");
  });

  it("names the inputs a dial of the board turns as the canvas does, by their labels", async () => {
    const { element } = bench('column = dial "Column" value: nights @ 0 0\nn = nights @ 300 0\nbars table: n y: column.value @ 600 0');
    await settle();
    element.querySelector(".wb-board .wb-dial")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(element.querySelector(".wb-pointed")?.textContent).toBe("Column turns height of Bars. It is lit on the canvas.");
  });

  it("opens any of the page's blueprints, says what it is about, and Reset goes back to it", () => {
    const nights = anExample("n = nights @ 0 0", "Nights", "The nights alone.");
    const bars = anExample("m = nights @ 0 0\nbars table: m @ 400 0", "Bars of nights", "A bar a year.");
    const { element, opened, kept } = bench([nights, bars]);
    expect(element.querySelector(".wb-about")?.textContent).toBe("Nights The nights alone.");
    (element.querySelector(".wb-examples-button") as HTMLButtonElement).click();
    const buttons = [...element.querySelectorAll<HTMLButtonElement>(".wb-examples li button")];
    expect(buttons.map((button) => [button.querySelector("strong")?.textContent, button.className])).toEqual([["Nights", "current"], ["Bars of nights", ""]]);
    buttons[1]?.click();
    expect([...element.querySelectorAll(".wb-node")].map((node) => node.getAttribute("data-node"))).toEqual(["m", "bars"]);
    expect(element.querySelector(".wb-about")?.textContent).toBe("Bars of nights A bar a year.");
    expect(opened).toEqual([bars]);
    const from = element.querySelector('.wb-node[data-node="m"] input[type="number"]') as HTMLInputElement;
    from.value = "2010";
    from.dispatchEvent(new Event("change"));
    expect(kept.at(-1)).toContain("m = nights from: 2010");
    (element.querySelector('button[title^="Reset"]') as HTMLButtonElement).click();
    expect([...element.querySelectorAll(".wb-node")].map((node) => node.getAttribute("data-node"))).toEqual(["m", "bars"]);
    expect(kept.at(-1)).toBeNull();
  });

  it("opens an example whose names the one before used for other kinds of node, nothing of the one before left on it", async () => {
    const dialled = anExample('x = dial "Place" value: X4 @ 0 0\nn = nights place: x @ 300 0', "Dialled");
    const plain = anExample("x = nights @ 0 0\nbars table: x @ 400 0", "Plain");
    const { workbench, element } = bench([dialled, plain]);
    await settle();
    expect(() => workbench.open(plain)).not.toThrow();
    expect(element.querySelector(".wb-about strong")?.textContent).toBe("Plain");
    expect(element.querySelector('.wb-node[data-node="x"] .wb-foot')?.textContent).toBe("");
    await settle();
    expect(element.querySelector(".wb-wire-hit title")?.textContent).toBe("a table: 5 rows · year, nights");
  });

  it("opens an example as the reader left it, kept apart from the rest", () => {
    const nights = anExample("n = nights @ 0 0", "Nights");
    const bars = anExample("m = nights @ 0 0", "Bars of nights");
    const { workbench, element } = bench([nights, bars], {}, { "Bars of nights": "m = nights @ 0 0\nbars table: m @ 400 0" });
    expect([...element.querySelectorAll(".wb-node")].map((node) => node.getAttribute("data-node"))).toEqual(["n"]);
    workbench.open(bars);
    expect([...element.querySelectorAll(".wb-node")].map((node) => node.getAttribute("data-node"))).toEqual(["m", "bars"]);
    expect(element.querySelector(".wb-status")?.textContent).toContain("As you left it");
  });

  it("offers no examples when the page has only the one, nor New but on the whole window, where a blueprint of the reader's own makes two to open, until it is thrown away", async () => {
    const { element } = bench([anExample("n = nights @ 0 0", "Nights")]);
    const hidden = () => [".wb-examples-button", ".wb-new-button"].map((selector) => element.querySelector<HTMLElement>(selector)?.hidden);
    expect(hidden()).toEqual([true, true]);
    element.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
    expect(hidden(), "on the whole window").toEqual([true, false]);
    element.querySelector<HTMLButtonElement>(".wb-new-button")?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".wb-new li button")].find((button) => button.querySelector("strong")?.textContent === "Nights")!.click();
    expect(hidden(), "one of the reader's own begun").toEqual([false, false]);
    element.querySelector<HTMLButtonElement>(".wb-examples-button")?.click();
    element.querySelector<HTMLButtonElement>(".wb-yours .wb-throw")?.click();
    element.querySelector<HTMLButtonElement>(".wb-yours .wb-throw-yes")?.click();
    expect([element.querySelector(".wb-about strong")?.textContent, ...hidden()], "thrown away").toEqual(["Nights", true, false]);
  });

  it("says how to use it, where the hands are, and closes", () => {
    const { element } = bench("n = nights @ 0 0");
    (element.querySelector(".wb-help-button") as HTMLButtonElement).click();
    expect(element.querySelector(".wb-help")?.textContent).toContain("Drag from a pin");
    expect([element.querySelector(".wb-help li strong")?.textContent, element.querySelector(".wb-help-keys")?.textContent, element.querySelector(".wb-help-keys + ul li:last-child strong")?.textContent], "how to change it first, the keys last").toEqual(["Turn a dial on the board", "Keys", "Escape"]);
    (element.querySelector(".wb-help-close") as HTMLButtonElement).click();
    expect(element.querySelector(".wb-help")).toBeNull();
  });

  /** What the study of the blueprints found: the help stayed open over the board and its dials through two of Anna's tasks, at every press elsewhere, until she found its ✕. */
  it("says on the button of each panel whether it is open, puts the panel away at a press elsewhere, but for the text, and at its own button pressed again, a press and its click", () => {
    const { element } = bench([anExample("n = nights @ 0 0", "Nights"), anExample("m = nights @ 0 0", "Bars of nights")]);
    element.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
    const buttons = [".wb-examples-button", ".wb-new-button", 'button[title^="The blueprint as text"]', ".wb-help-button"];
    const said = () => buttons.map((selector) => element.querySelector(selector)?.getAttribute("aria-expanded"));
    const open = () => element.querySelector(".wb-examples, .wb-text, .wb-help")?.className ?? null;
    const pressed = (selector: string) => pressAsABrowserDoes(element.querySelector(selector)!);
    expect(said(), "none open").toEqual(["false", "false", "false", "false"]);
    pressed(".wb-help-button");
    expect([said(), open()], "the help").toEqual([["false", "false", "false", "true"], "wb-help"]);
    pressed('button[title^="The blueprint as text"]');
    expect([said(), open()], "the text, in its place").toEqual([["false", "false", "true", "false"], "wb-text"]);
    pressAsABrowserDoes(element.querySelector(".wb-canvas")!);
    expect([said(), open()], "the text, at a press on the canvas, which is a look at what it says").toEqual([["false", "false", "true", "false"], "wb-text"]);
    pressed('button[title^="The blueprint as text"]');
    expect([said(), open()], "the text, its button pressed again").toEqual([["false", "false", "false", "false"], null]);
    pressed(".wb-examples-button");
    pressed(".wb-examples-button");
    expect([said(), open()], "the examples, their button pressed again").toEqual([["false", "false", "false", "false"], null]);
    pressed(".wb-new-button");
    expect([said(), open()], "New").toEqual([["false", "true", "false", "false"], "wb-examples wb-new"]);
    pressAsABrowserDoes(element.querySelector(".wb-canvas")!);
    expect([said(), open()], "New, at a press on the canvas").toEqual([["false", "false", "false", "false"], null]);
  });

  /**
   * What the review of the panels found: on a phone the bar takes two rows,
   * and each panel, opened a row under the bench's top, covered the second,
   * ? among them, whose help says a panel goes at its button pressed again.
   * Each opens in the place right after the bar, where its last row ends,
   * and so comes right after it as the bench is read aloud.
   */
  it("opens each panel right after the bar, where its last row ends, however many it takes, and where it is read next", () => {
    const { element } = bench([anExample("n = nights @ 0 0", "Nights"), anExample("m = nights @ 0 0", "Bars of nights")]);
    element.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
    const bar = element.querySelector(".wb-bar")!;
    const panels = [".wb-help-button", ".wb-examples-button", ".wb-new-button", 'button[title^="The blueprint as text"]'].map((button) => {
      element.querySelector<HTMLButtonElement>(button)?.click();
      const panel = element.querySelector('[role="dialog"].wb-help, [role="dialog"].wb-examples, .wb-text');
      return [panel?.className, panel?.parentElement === bar.nextElementSibling];
    });
    expect(panels).toEqual([
      ["wb-help", true],
      ["wb-examples", true],
      ["wb-examples wb-new", true],
      ["wb-text", true],
    ]);
  });

  it("chooses nodes in a rectangle dragged with Shift", () => {
    const { element } = bench("a = nights @ 0 0\nb = nights @ 0 200\nc = nights @ 600 0");
    const canvas = element.querySelector(".wb-canvas")!;
    press(canvas, { clientX: -10, clientY: -10 }, { shiftKey: true });
    move(canvas, { clientX: NODE.width + 20, clientY: 400 });
    release(canvas, { clientX: NODE.width + 20, clientY: 400 });
    expect([...element.querySelectorAll(".wb-node.selected")].map((node) => node.getAttribute("data-node"))).toEqual(["a", "b"]);
  });

  it("draws a rectangle dragged with Shift where the hand has it, and moves a node dragged as far as the hand went, on a view come nearer and moved about", () => {
    const { element } = bench("a = nights @ 0 0\nb = nights @ 0 200");
    sized(element, 800, 600);
    const canvas = element.querySelector(".wb-canvas")!;
    element.querySelector<HTMLButtonElement>('button[title^="Zoom in"]')!.click();
    press(canvas, { clientX: 700, clientY: 500 });
    move(canvas, { clientX: 650, clientY: 470 });
    release(canvas, { clientX: 650, clientY: 470 });
    const { x, y, zoom } = looking(element);
    expect([zoom === 1, x === 0, y === 0], `looked at from ${x}, ${y}, ${zoom}`).toEqual([false, false, false]);
    press(canvas, { clientX: 600, clientY: 300 }, { shiftKey: true });
    move(canvas, { clientX: 480, clientY: 350 });
    const { left, top, width, height } = element.querySelector<HTMLElement>(".wb-marquee")!.style;
    expect([left, top, width, height].map((px) => Math.round(Number.parseFloat(px)))).toEqual([480, 300, 120, 50]);
    release(canvas, { clientX: 480, clientY: 350 });
    /** Where a's title is on the screen, a little way into it from the corner that stands at 0, 0 of the blueprint. */
    const title = { clientX: x + 20 * zoom, clientY: y + 10 * zoom };
    press(element.querySelector('.wb-node[data-node="a"] .wb-head')!, title);
    move(canvas, { clientX: title.clientX + 50, clientY: title.clientY + 25 });
    release(canvas, { clientX: title.clientX + 50, clientY: title.clientY + 25 });
    const a = element.querySelector<HTMLElement>('.wb-node[data-node="a"]')!;
    expect([a.style.left, a.style.top], "as far as the hand went, in the blueprint's units").toEqual([`${Math.round(50 / zoom)}px`, `${Math.round(25 / zoom)}px`]);
  });

  it("takes into a rectangle only what it touches: one drawn just beside a dial, narrower than other nodes, takes nothing", () => {
    const { element } = bench('place = dial "Station" value: X4 @ 0 0\nn = nights place: place @ 400 0');
    const canvas = element.querySelector(".wb-canvas")!;
    press(canvas, { clientX: NODE.dial + 10, clientY: 10 }, { shiftKey: true });
    move(canvas, { clientX: NODE.dial + 40, clientY: 40 });
    release(canvas, { clientX: NODE.dial + 40, clientY: 40 });
    expect(element.querySelectorAll(".wb-node.selected").length).toBe(0);
  });
});

describe("the whole window, to work on it", () => {
  const NIGHTS = anExample("n = nights @ 0 0\nbars table: n @ 400 0", "Nights");
  const shown = (element: HTMLElement) => [...element.querySelectorAll<HTMLButtonElement>(".wb-bar button")].filter((button) => !button.hidden).map((button) => button.textContent);

  it("is a dialog named after the example open, the tab named after it too, its way back to the page first in its bar where Full screen stood, the keyboard on the canvas", () => {
    const { element } = bench([NIGHTS]);
    expect(shown(element)[0], "in the page").not.toBe("← Back to the page");
    const full = element.querySelector<HTMLButtonElement>(".wb-full-button")!;
    full.focus();
    full.click();
    expect([element.classList.contains("full"), element.getAttribute("role"), element.getAttribute("aria-modal"), element.getAttribute("aria-label"), document.title]).toEqual([true, "dialog", "true", "Nights", "Editing: Nights"]);
    expect(shown(element)[0]).toBe("← Back to the page");
    expect(shown(element)).not.toContain("Full screen");
    expect(document.activeElement).toBe(element.querySelector(".wb-canvas"));
  });

  it("gives the page back by its way out, the keyboard on the button that opened it, Full screen there again", async () => {
    const { element } = bench([NIGHTS]);
    const full = element.querySelector<HTMLButtonElement>(".wb-full-button")!;
    full.focus();
    full.click();
    const back = travelled();
    element.querySelector<HTMLButtonElement>(".wb-back")?.click();
    await back;
    expect([element.classList.contains("full"), element.hasAttribute("role"), document.activeElement === full, shown(element).includes("← Back to the page")]).toEqual([false, false, true, false]);
  });

  it("lets go of one thing at a time on Escape — the help, a node dragged, the keyboard in a field, the chosen node — and gives the page back only on the Escape after", async () => {
    const { element } = bench([NIGHTS]);
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    element.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
    press(element.querySelector('.wb-node[data-node="bars"] .wb-head')!, { clientX: 420, clientY: 10 });
    move(canvas, { clientX: 470, clientY: 60 });
    // Opened once the node is pressed, which would put it away, by its button pressed with the keyboard.
    element.querySelector<HTMLButtonElement>(".wb-help-button")?.click();
    const field = element.querySelector<HTMLElement>('.wb-node[data-node="n"] .wb-edit input')!;
    field.focus();
    const held = () => [element.querySelector(".wb-help") !== null, element.querySelector<HTMLElement>('.wb-node[data-node="bars"]')?.style.left !== "400px", document.activeElement === field, element.querySelector(".wb-node.selected") !== null, element.classList.contains("full")];
    expect(held(), "all of it").toEqual([true, true, true, true, true]);
    key(field, "Escape");
    expect(held(), "the help").toEqual([false, true, true, true, true]);
    key(field, "Escape");
    expect(held(), "the drag").toEqual([false, false, true, true, true]);
    key(field, "Escape");
    expect([...held(), document.activeElement === canvas], "the field").toEqual([false, false, false, true, true, true]);
    key(canvas, "Escape");
    expect(held(), "the chosen").toEqual([false, false, false, false, true]);
    const back = travelled();
    key(canvas, "Escape");
    await back;
    expect(held(), "the whole window").toEqual([false, false, false, false, false]);
  });

  it("puts away what was opened on the whole window to work there as the browser's Back gives the page back — the menu, a look at an output, the help, the examples — and stops a node being dragged where it stood", async () => {
    const { element } = bench([NIGHTS, anExample("m = nights @ 0 0", "Bars of nights")]);
    await settle();
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    const leftAfter = async (open: () => void) => {
      element.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
      open();
      const back = travelled();
      window.history.back();
      await back;
      return element.classList.contains("full");
    };
    expect(await leftAfter(() => element.querySelector<HTMLButtonElement>(".wb-add")?.click()), "left").toBe(false);
    expect([element.querySelector(".wb-menu"), element.querySelector(".wb-status")?.textContent === workbenchSaid.choosing.hand], "the menu").toEqual([null, false]);
    await leftAfter(() => element.querySelector<HTMLButtonElement>('.wb-node[data-node="n"] .wb-peek')?.click());
    expect(element.querySelector(".wb-peek-panel"), "a look at an output").toBeNull();
    await leftAfter(() => element.querySelector<HTMLButtonElement>(".wb-help-button")?.click());
    expect(element.querySelector(".wb-help"), "the help").toBeNull();
    await leftAfter(() => element.querySelector<HTMLButtonElement>(".wb-examples-button")?.click());
    expect(element.querySelector(".wb-examples"), "the examples").toBeNull();
    await leftAfter(() => {
      press(element.querySelector('.wb-node[data-node="bars"] .wb-head')!, { clientX: 420, clientY: 10 });
      move(canvas, { clientX: 470, clientY: 60 });
    });
    expect([element.querySelector<HTMLElement>('.wb-node[data-node="bars"]')?.style.left, element.querySelector('.wb-node[data-node="bars"]')?.classList.contains("selected")], "the node dragged, where it stood and still chosen").toEqual(["400px", true]);
  });

  it("keeps the text open over the bench as the browser's Back gives the page back, with what was typed in it", async () => {
    const { element } = bench([NIGHTS]);
    element.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".wb-bar button")].find((button) => button.textContent === "Text")?.click();
    const area = element.querySelector<HTMLTextAreaElement>(".wb-text-area")!;
    area.value += "\nmore = nights";
    const back = travelled();
    window.history.back();
    await back;
    expect([element.classList.contains("full"), element.querySelector<HTMLTextAreaElement>(".wb-text-area")?.value.endsWith("more = nights")]).toEqual([false, true]);
  });

  it("runs the blueprint as it enters, though it never came near the screen: it opened there by a link, asleep", async () => {
    const workbench = new Workbench({ kit: aKit, files: new FilesInBrowser(async () => ""), examples: [NIGHTS], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
    made.push(workbench);
    document.body.replaceChildren(workbench.element);
    workbench.element.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
    await settle();
    expect(workbench.element.querySelector(".wb-cards .bp-painting svg")).not.toBeNull();
  });

  it("names the dialog and the tab after another example opened there", () => {
    const { element } = bench([NIGHTS, anExample("m = nights @ 0 0", "Bars of nights")]);
    element.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
    element.querySelector<HTMLButtonElement>(".wb-examples-button")?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".wb-examples button")].find((button) => button.textContent?.startsWith("Bars of nights"))?.click();
    expect([element.getAttribute("aria-label"), document.title]).toEqual(["Bars of nights", "Editing: Bars of nights"]);
  });

  it("offers to hide the browser's own frame as well where the browser can, and only there", () => {
    const { element } = bench([NIGHTS]);
    const whole = element.querySelector<HTMLButtonElement>(".wb-browser-full")!;
    element.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
    expect(whole.hidden, "a browser that cannot: an iPhone, or this one").toBe(true);
    Object.defineProperty(document, "fullscreenEnabled", { configurable: true, get: () => true });
    try {
      const asked = vi.fn(async () => {});
      element.requestFullscreen = asked;
      const { element: another } = bench([NIGHTS]);
      another.requestFullscreen = asked;
      another.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
      const offered = another.querySelector<HTMLButtonElement>(".wb-browser-full")!;
      expect([offered.hidden, offered.textContent]).toEqual([false, "⤢"]);
      offered.click();
      expect(asked).toHaveBeenCalledTimes(1);
    } finally {
      Reflect.deleteProperty(document, "fullscreenEnabled");
    }
  });

  it("moves about the canvas on the whole window by the wheel, though not by a turn of it that began over the board, the board scrolled and the canvas slid under the pointer: the blueprint stays where it was", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      const { workbench, element } = bench([NIGHTS]);
      sized(element, 900, 600);
      workbench.placed();
      element.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
      const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
      const board = element.querySelector<HTMLElement>(".wb-board")!;
      const wheel = (on: HTMLElement, deltaY: number) => on.dispatchEvent(new WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true }));
      const before = looking(element);
      wheel(board, -100);
      vi.advanceTimersByTime(16);
      expect(wheel(canvas, -100), "the turn begun over the board, let go on").toBe(true);
      expect(looking(element), "the blueprint where it was").toEqual(before);
      vi.advanceTimersByTime(1000);
      expect(wheel(canvas, -100), "a turn begun over the canvas, the canvas's").toBe(false);
      expect(looking(element).y).toBe(before.y + 100);
    } finally {
      vi.useRealTimers();
    }
  });

  it("says what Fit does, the same in the page as on the whole window: as much of the blueprint as can be read", async () => {
    const { element } = bench([NIGHTS]);
    const fit = element.querySelector<HTMLButtonElement>('button[title^="Fit "]')!;
    const said = () => [fit.title, fit.getAttribute("aria-label")];
    const asMuch = "Fit as much of the blueprint into view as can be read (F)";
    expect(said(), "in the page").toEqual([asMuch, asMuch]);
    element.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
    expect(said(), "on the whole window").toEqual([asMuch, asMuch]);
    const back = travelled();
    element.querySelector<HTMLButtonElement>(".wb-back")?.click();
    await back;
    expect(said(), "in the page again").toEqual([asMuch, asMuch]);
  });

  /**
   * Marta, on her phone, could neither pinch a canvas in the page nor turn a
   * wheel, and Fit stood in the bar, a row of buttons away from what it
   * fits: map-like controls over the canvas are where a thumb looks for
   * them.
   */
  it("offers +, − and Fit over the canvas, out of its bar: + and − come nearer and go further about the middle of the view, − further than Fit looks from if asked, and Fit looks again from as far as can be read", () => {
    const { element } = bench("a = nights @ 0 0\nb = nights @ 3000 0");
    sized(element, 900, 600);
    const zoom = (title: string) => element.querySelector<HTMLButtonElement>(`button[title^="${title}"]`)!;
    const [nearer, further, fit] = [zoom("Zoom in"), zoom("Zoom out"), zoom("Fit ")];
    expect([nearer, further, fit].map((button) => [button.textContent, button.closest('[role="group"]')?.getAttribute("aria-label"), button.closest(".wb-bar")])).toEqual([
      ["+", "Zoom", null],
      ["−", "Zoom", null],
      ["Fit", "Zoom", null],
    ]);
    fit.click();
    const fitted = looking(element);
    /** The point of the blueprint in the middle of the view. */
    const middle = () => {
      const at = looking(element);
      return [(450 - at.x) / at.zoom, (300 - at.y) / at.zoom];
    };
    const [x, y] = middle();
    nearer.click();
    expect(looking(element).zoom, "nearer").toBeGreaterThan(fitted.zoom);
    expect(middle().map((at) => Math.round(at * 1000) / 1000), "the middle where it was").toEqual([x, y].map((at) => Math.round(at! * 1000) / 1000));
    for (let step = 0; step < 8; step += 1) further.click();
    expect(looking(element).zoom, "further than titles can be read").toBeLessThan(LEGIBLE);
    fit.click();
    expect(looking(element)).toEqual(fitted);
  });

  /** The review of the step that put +, − and Fit over the canvas found the node Fit left at the canvas's right edge under them, at a desk, its caption and its foot covered. */
  it("fits a blueprint seen whole clear of +, − and Fit, which stand over the canvas's right edge", () => {
    const { element } = bench("n = nights @ 0 0\nm = nights @ 700 0");
    sized(element, 900, 600);
    // Where they stand, in from the canvas's right edge, as a desk draws them: jsdom lays nothing out.
    vi.spyOn(element.querySelector(".wb-zoom")!, "getBoundingClientRect").mockReturnValue(new DOMRect(848, 470, 42, 120));
    element.querySelector<HTMLButtonElement>('button[title^="Fit "]')!.click();
    const { x, zoom } = looking(element);
    expect([zoom >= LEGIBLE, Math.round(x + (700 + NODE.width) * zoom)], "seen whole, its right edge a little clear of them").toEqual([true, 848 - 8]);
  });

  it("fits no further than its titles can be read, in the page as on the whole window: a blueprint too wide to be seen whole from there is seen from where its data comes in", () => {
    const { workbench, element } = bench("a = nights @ 0 0\nb = nights @ 3000 0");
    sized(element, 900, 600);
    workbench.placed();
    expect([looking(element).zoom, looking(element).x], "in the page, put there").toEqual([LEGIBLE, 32]);
    element.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
    key(element.querySelector(".wb-canvas")!, "f");
    expect([looking(element).zoom, looking(element).x], "on the whole window, by F").toEqual([LEGIBLE, 32]);
  });

  /**
   * Pere reads the page at 150 %, and his browser's zoom made the canvas
   * narrower in its pixels, which the fit then looked at from further: a
   * box's title stood on a line of 11.8 pixels of his screen at 100 % and of
   * 11.5 at 150 %, half the size of the words around it.
   */
  it("is drawn bigger by a browser zoomed in, which makes the canvas narrower in its pixels: put on a page so zoomed, or another example opened there, it is looked at from no further than at 100 %, what no longer fits moved to", () => {
    const blueprint = "a = nights @ 0 0\nb = nights @ 1264 0";
    /** How big a pixel of the blueprint is on the reader's screen, the canvas as wide as a window of 1400 pixels leaves it at this zoom. */
    const drawnAt = (zoomed: number, opened: boolean) => {
      const wide = anExample(blueprint, "Wide");
      const { workbench, element } = bench(opened ? [anExample("n = nights @ 0 0", "Small"), wide] : [wide]);
      sized(element, 1347 / zoomed, 493);
      workbench.placed();
      if (opened) workbench.open(wide);
      return looking(element).zoom * zoomed;
    };
    expect(drawnAt(1.5, false), "put on the page").toBeGreaterThan(drawnAt(1, false));
    expect(drawnAt(1.5, true), "another example opened").toBeGreaterThan(drawnAt(1, true));
  });

  it("fits again as the room it is worked in changes, while it looks as Fit left it; moved by a hand, it keeps what was in the middle in the middle", () => {
    const told: (() => void)[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          told.push(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
    const { workbench, element } = bench("a = nights @ 0 0\nb = nights @ 600 0");
    const resized = (width: number, height: number) => {
      sized(element, width, height);
      for (const callback of told) callback();
    };
    resized(500, 400);
    workbench.placed();
    const before = looking(element);
    resized(1000, 400);
    expect(looking(element).zoom, "fitted again, nearer").toBeGreaterThan(before.zoom);
    const canvas = element.querySelector(".wb-canvas")!;
    const fitted = looking(element);
    press(canvas, { clientX: 300, clientY: 200 });
    move(canvas, { clientX: 250, clientY: 200 });
    release(canvas, { clientX: 250, clientY: 200 });
    const moved = looking(element);
    expect([Math.round(moved.x - fitted.x), Math.round(moved.y - fitted.y), moved.zoom], "moved with the hand, from where it looked").toEqual([-50, 0, fitted.zoom]);
    resized(800, 400);
    expect(looking(element)).toEqual({ x: moved.x - 100, y: moved.y, zoom: moved.zoom });
  });

  it("is offered over a canvas in the page under fingers, which scroll the page there: the line says to tap it, and there it talks of taps", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", media: query }));
    const { element } = bench("");
    const said = () => element.querySelector(".wb-status")?.textContent;
    const workOn = element.querySelector<HTMLButtonElement>(".wb-work-on")!;
    expect([said(), element.querySelector(".wb-blank")?.textContent]).toEqual([workbenchSaid.begin.fingers, workbenchSaid.blank.fingers]);
    expect(said()).toContain(`Tap ${workOn.textContent}`);
    workOn.click();
    expect([element.classList.contains("full"), said()]).toEqual([true, workbenchSaid.begin.taps]);
    expect(said()).toContain(`Tap ${element.querySelector(".wb-add")?.textContent}`);
  });
});

/**
 * Marta, on a phone, could not drag from a dot 2.8 pixels across to another;
 * and David sometimes found the LCARS display's Feed, a press and then a
 * press, easier than the canvas. So an output's dot pressed and let go where it came down
 * is held, the boxes that can read it lit, and the box pressed next reads it.
 */
describe("an output wired by two presses: its dot, then a box", () => {
  /** Where a dot of a node of a kind is drawn, on a canvas looked at as it is. */
  const dotAt = (element: HTMLElement, node: string, kind: string, pin: string, side: "inputs" | "outputs" = "outputs") => {
    const view = element.querySelector<HTMLElement>(`.wb-node[data-node="${node}"]`)!;
    const at = nodeShapeOf(aKit.kinds.get(kind))[side].get(pin)!;
    return { clientX: Number.parseFloat(view.style.left) + at.x, clientY: Number.parseFloat(view.style.top) + at.y };
  };
  const dot = (element: HTMLElement, node: string, pin: string, side = "output") => element.querySelector(`.wb-node[data-node="${node}"] .wb-pin[data-pin="${pin}"][data-side="${side}"]`)!;
  /** A press let go where it came down: a click, or a finger's tap. */
  const tap = (element: HTMLElement, target: Element, point: { clientX: number; clientY: number }, extra: PointerEventInit = {}) => {
    target.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0, ...point, ...extra } as PointerEventInit));
    element.querySelector(".wb-canvas")!.dispatchEvent(new Pointer("pointerup", { bubbles: true, button: 0, ...point, ...extra } as PointerEventInit));
  };
  /** A box pressed where its title stands. */
  const onBox = (element: HTMLElement, node: string, extra: PointerEventInit = {}) => {
    const view = element.querySelector<HTMLElement>(`.wb-node[data-node="${node}"]`)!;
    tap(element, view.querySelector(".wb-title")!, { clientX: Number.parseFloat(view.style.left) + 20, clientY: Number.parseFloat(view.style.top) + 10 }, extra);
  };
  const holding = (element: HTMLElement) => element.querySelector(".wb-canvas")!.classList.contains("holding");
  const lit = (element: HTMLElement) => [...element.querySelectorAll(".wb-pin.fits")].map((pin) => `${pin.closest(".wb-node")?.getAttribute("data-node")}.${pin.getAttribute("data-pin")}`);
  const wires = (element: HTMLElement) => [...element.querySelectorAll<SVGElement>(".wb-wire-hit")].map((hit) => hit.dataset["to"]?.replace("\u0000", "."));
  const undoSays = (element: HTMLElement) => element.querySelector<HTMLButtonElement>('.wb-bar button[title^="Undo"]')?.title;

  it("holds an output whose dot is pressed and let go where it came down, lighting what can read it, and wires it into the box pressed next, into the one input of it that takes it, saying each step", async () => {
    const { element } = bench("n = nights @ 0 0\nb = bars @ 400 0\nr = readout @ 400 300");
    tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
    expect([holding(element), lit(element), wires(element), status(element)]).toEqual([true, ["b.table"], [], "Now press the node that should read Nights; a press elsewhere, or Escape, lets it go."]);
    expect(element.querySelector('.wb-node[data-node="n"] .wb-pin.held')?.getAttribute("data-pin"), "the dot held").toBe("table");
    onBox(element, "b");
    expect([holding(element), lit(element), wires(element), status(element)]).toEqual([false, [], ["b.table"], "Bars' “table” now reads Nights."]);
    expect(undoSays(element)).toBe("Undo: Nights wired into Bars (Ctrl+Z)");
    await settle();
    expect(element.querySelector(".wb-board .bp-painting svg")).not.toBeNull();
  });

  it("says what reads what by the output held, where its node gives several, and goes in place of what fed that input", () => {
    const { element, kept } = bench('n = nights @ 0 0\nm = nights "Hours" @ 0 300\nt = trend table: n @ 400 0\nb = bars table: m line: t.line @ 800 0');
    tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
    onBox(element, "b");
    expect([wires(element).sort(), status(element)]).toEqual([["b.line", "b.table", "t.table"], "Bars' “table” now reads Nights."]);
    expect(kept.at(-1), "in place of Hours").toMatch(/^b = bars table: n line: t\.line @/m);
    key(element.querySelector(".wb-canvas")!, "z", { ctrlKey: true });
    const trend = { clientX: 400 + NODE.width, clientY: NODE.header + NODE.row / 2 + 3 * NODE.row };
    tap(element, dot(element, "t", "line"), trend);
    expect(status(element)).toBe("Now press the node that should read fitted line of Trend; a press elsewhere, or Escape, lets it go.");
  });

  it("lets go of what it holds, changing nothing, at a press on empty space, on the box it is on, at Escape, at a key, or at a press off the canvas, but on +, − and Fit, or F; a drag across the canvas moves about and keeps holding it", () => {
    const { element } = bench("n = nights @ 0 0\nb = bars @ 400 0");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    const hold = () => {
      tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
      expect(holding(element)).toBe(true);
    };
    const letGo = (how: string) => expect([holding(element), lit(element), wires(element), status(element), can(element, "Undo")], how).toEqual([false, [], [], workbenchSaid.begin.hand, false]);
    hold();
    tap(element, canvas, { clientX: 300, clientY: 500 });
    letGo("a press on empty space");
    hold();
    onBox(element, "n");
    letGo("a press on its own box");
    hold();
    key(canvas, "Escape");
    letGo("Escape");
    hold();
    for (const button of element.querySelectorAll<HTMLButtonElement>(".wb-zoom button")) {
      button.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0 }));
      button.click();
    }
    expect(holding(element), "+, − and Fit pressed").toBe(true);
    key(canvas, "f");
    expect(holding(element), "F, which fits as Fit does").toBe(true);
    element.querySelector(".wb-bar button")!.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0 }));
    letGo("a press on the bar over the canvas");
    hold();
    const keeping = document.body.appendChild(document.createElement("button"));
    keeping.addEventListener("pointerdown", (event) => event.stopPropagation());
    keeping.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0 }));
    keeping.remove();
    letGo("a press on something beside it on the page that keeps its presses to itself");
    hold();
    key(canvas, "a", { ctrlKey: true });
    expect(holding(element), "a key that does something else").toBe(false);
    element.querySelector(".wb-canvas")!.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0, clientX: 300, clientY: 500 }));
    release(canvas, { clientX: 300, clientY: 500 });
    hold();
    const before = looking(element);
    press(canvas, { clientX: 100, clientY: 500 });
    move(canvas, { clientX: 150, clientY: 520 });
    release(canvas, { clientX: 150, clientY: 520 });
    expect([holding(element), looking(element).x - before.x, looking(element).y - before.y], "a drag across the canvas").toEqual([true, 50, 20]);
    onBox(element, "b");
    expect(wires(element)).toEqual(["b.table"]);
  });

  it("takes a press anywhere on a box, on a field of it too, which it does not open, as a press on that box", () => {
    const { element } = bench("n = nights @ 0 0\nk = keep @ 400 0");
    tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
    const field = element.querySelector<HTMLElement>('.wb-node[data-node="k"] .wb-edit select, .wb-node[data-node="k"] .wb-edit input')!;
    tap(element, field, { clientX: 500, clientY: NODE.header + NODE.row * 2 });
    expect([wires(element), status(element)]).toEqual([["k.table"], "Keep rows reads it now. Now press the node that should read Keep rows."]);
  });

  it("asks at a box where more than one input takes what is held which one is to read it, each by name and what it would read in place of; the one chosen reads it, and Escape lets go of both the question and what is held", () => {
    const { element, kept } = bench('a = nights "Hours" @ 0 0\nb = nights @ 0 300\nj = join left: a @ 400 0');
    tap(element, dot(element, "b", "table"), dotAt(element, "b", "nights", "table"));
    onBox(element, "j");
    const which = element.querySelector<HTMLElement>(".wb-canvas .wb-which")!;
    expect(which.querySelector("p")?.textContent).toBe("Which input of Join should read Nights?");
    expect([...which.querySelectorAll("button")].map((button) => button.textContent)).toEqual(["leftin place of Hours", "right"]);
    expect([holding(element), status(element)]).toEqual([true, "Choose the input of Join that should read it; Escape lets it go."]);
    expect(lit(element), "what can read it, lit while it is asked").toEqual(["j.left", "j.right"]);
    [...which.querySelectorAll<HTMLButtonElement>("button")][0]!.click();
    expect([element.querySelector(".wb-which"), holding(element), wires(element), status(element)]).toEqual([null, false, ["j.left"], "Join's “left” now reads Nights."]);
    expect(kept.at(-1), "in place of Hours").toMatch(/^j = join left: b @/m);
    tap(element, dot(element, "a", "table"), dotAt(element, "a", "nights", "table"));
    onBox(element, "j");
    onBox(element, "b");
    expect([element.querySelector(".wb-which"), holding(element), wires(element), [...element.querySelectorAll(".wb-node.selected")].map((node) => node.getAttribute("data-node"))], "a press on another box, which is chosen as it is with nothing held").toEqual([null, false, ["j.left"], ["b"]]);
    tap(element, dot(element, "b", "table"), dotAt(element, "b", "nights", "table"));
    onBox(element, "j");
    expect([element.querySelector(".wb-which"), wires(element).sort(), status(element)], "the one left that does not read it already").toEqual([null, ["j.left", "j.right"], "Join's “right” now reads Nights."]);

    const other = bench("d = dial value: 3 @ 0 0\nk = keep @ 400 0").element;
    tap(other, dot(other, "d", "value"), dotAt(other, "d", "dial", "value"));
    onBox(other, "k");
    expect([...other.querySelectorAll(".wb-which button strong")].map((name) => name.textContent)).toEqual(["column", "is", "value"]);
    key(other.querySelector(".wb-which button")!, "Escape");
    expect([other.querySelector(".wb-which"), holding(other), wires(other), status(other), other.classList.contains("full")]).toEqual([null, false, [], workbenchSaid.begin.hand, false]);
  });

  it("draws no ＋ on a wire while a dot is held, where one stands on the wires of the node chosen, and draws it again once it is let go", () => {
    const { element } = bench("n = nights @ 0 0\nb = bars table: n @ 400 0\nc = bars @ 400 300");
    chooseNode(element, "n");
    expect(element.querySelectorAll(".wb-plus").length).toBe(1);
    tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
    expect([holding(element), element.querySelectorAll(".wb-plus").length]).toEqual([true, 0]);
    key(element.querySelector(".wb-canvas")!, "Escape");
    expect([holding(element), element.querySelectorAll(".wb-plus").length]).toEqual([false, 1]);
  });

  it("refuses, in words, a box that cannot read what is held, and lets go", () => {
    const { element } = bench("n = nights @ 0 0\nr = readout @ 400 0");
    tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
    onBox(element, "r");
    expect([holding(element), wires(element), status(element)]).toEqual([false, [], "Not wired: Number cannot take a table."]);
  });

  it("holds next the step it was pressed into, where that gives on what it was handed and nothing reads it yet, so that a third press puts it in the chain: Marta put a Keep rows standing on its own between two steps so", () => {
    const { element, kept } = bench("n = nights @ 0 0\ng = group table: n @ 400 0\nb = bars table: g @ 800 0\nk = keep @ 400 300");
    tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
    onBox(element, "k");
    expect([holding(element), lit(element), status(element)]).toEqual([true, ["g.table", "b.table"], "Keep rows reads it now. Now press the node that should read Keep rows."]);
    expect([...element.querySelectorAll(".wb-pin.held")].map((pin) => `${pin.closest(".wb-node")?.getAttribute("data-node")}.${pin.getAttribute("data-pin")} ${pin.getAttribute("data-side")}`), "its output, not its input of the same name").toEqual(["k.table output"]);
    onBox(element, "g");
    expect([holding(element), wires(element).sort(), status(element)], "the third press").toEqual([false, ["b.table", "g.table", "k.table"], "Group's “table” now reads Keep rows."]);
    expect(kept.at(-1)).toMatch(/^k = keep table: n\b/m);
    expect(kept.at(-1)).toMatch(/^g = group table: k\b/m);
  });

  /**
   * Held next, the line says only that the step reads it now, and what to
   * press after, which a phone's two lines hold; let go, it says what the
   * press did whole. A finger, which has no Escape, lets go by a tap
   * elsewhere, and that tap wiped it.
   */
  it("says, of a step held next and let go, by Escape or by a press elsewhere, which is how a finger lets go, what its press did", () => {
    const { element } = bench("n = nights @ 0 0\nk = keep @ 400 300");
    const canvas = element.querySelector(".wb-canvas")!;
    tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
    onBox(element, "k");
    key(canvas, "Escape");
    expect([holding(element), wires(element), status(element)], "Escape").toEqual([false, ["k.table"], "Keep rows' “table” now reads Nights."]);
    key(canvas, "z", { ctrlKey: true });
    tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
    onBox(element, "k");
    tap(element, canvas, { clientX: 300, clientY: 600 });
    expect([holding(element), wires(element), status(element)], "a press on empty space").toEqual([false, ["k.table"], "Keep rows' “table” now reads Nights."]);
    tap(element, canvas, { clientX: 300, clientY: 600 });
    expect(status(element), "the press after").toBe(workbenchSaid.begin.hand);
  });

  it("changes nothing at a click on an input's dot, nor at a drag from a dot that comes back to it; a drag from one dot to another still wires them", () => {
    const { element } = bench("n = nights @ 0 0\nb = bars table: n @ 400 0\nc = bars @ 400 300");
    const canvas = element.querySelector(".wb-canvas")!;
    tap(element, dot(element, "b", "table", "input"), dotAt(element, "b", "bars", "table", "inputs"));
    expect([holding(element), wires(element), status(element), can(element, "Undo")], "an input's dot").toEqual([false, ["b.table"], workbenchSaid.begin.hand, false]);
    const from = dotAt(element, "n", "nights", "table");
    press(dot(element, "n", "table"), from);
    move(canvas, { clientX: from.clientX + 120, clientY: from.clientY + 60 });
    release(canvas, from);
    expect([holding(element), wires(element), element.querySelector(".wb-menu")], "a drag back to its dot").toEqual([false, ["b.table"], null]);
    press(dot(element, "n", "table"), from);
    release(canvas, dotAt(element, "c", "bars", "table", "inputs"));
    expect([holding(element), wires(element).sort(), status(element)], "a drag to another dot").toEqual([false, ["b.table", "c.table"], "Wired: table of Nights into table of Bars."]);
  });

  it("under fingers, on the whole window, does it by taps, a dot taken by a finger that comes down within a fingertip of it, the nearest; in the page, where a finger scrolls the page, a tap holds nothing", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", media: query }));
    const { element } = bench("n = nights @ 0 0\nb = bars @ 400 0");
    const finger = { pointerType: "touch", pointerId: 4 } as PointerEventInit;
    const at = dotAt(element, "n", "nights", "table");
    tap(element, dot(element, "n", "table"), at, finger);
    expect(holding(element), "in the page").toBe(false);
    element.querySelector<HTMLButtonElement>(".wb-work-on")!.click();
    tap(element, element.querySelector('.wb-node[data-node="n"]')!, { clientX: at.clientX - 12, clientY: at.clientY + 16 }, finger);
    expect([holding(element), element.querySelector(".wb-pin.held")?.getAttribute("data-pin"), status(element)], "20 pixels from the dot").toEqual([true, "table", "Now tap the node that should read Nights; a tap elsewhere lets it go."]);
    tap(element, element.querySelector(".wb-canvas")!, { clientX: 400 - 14, clientY: dotAt(element, "b", "bars", "table", "inputs").clientY + 10 }, finger);
    expect([holding(element), wires(element), status(element)], "a tap beside the box's dot").toEqual([false, ["b.table"], "Bars' “table” now reads Nights."]);
    tap(element, element.querySelector('.wb-node[data-node="n"]')!, { clientX: at.clientX - 30, clientY: at.clientY + 20 }, finger);
    const chosen = () => [...element.querySelectorAll(".wb-node.selected")].map((node) => node.getAttribute("data-node"));
    expect([holding(element), chosen()], "36 pixels from it, a tap on its box, which chooses it").toEqual([false, ["n"]]);
    tap(element, dot(element, "n", "table"), at, finger);
    key(element.querySelector(".wb-canvas")!, "Escape");
    expect([holding(element), chosen(), element.classList.contains("full")], "Escape lets go of the dot held, and of nothing else").toEqual([false, ["n"], true]);
  });

  /**
   * What the review of the two presses found on a phone: a finger took any
   * dot within a fingertip before the box it came down on, so a box dragged
   * or tapped by its input rows, whose dots stand a row apart on its left
   * edge, pulled a wire off one of them, or chose nothing; and a dial, whose
   * input shows no dot, was dragged by the dot it does not draw into a menu
   * that wired a dial into it. Only an output's dot is held by a tap, and
   * only an output's is taken by a finger beside it.
   */
  it("under fingers, takes a box pressed on its input rows, a fingertip from their dots, for the box: dragged, it moves, keeping its wires, and tapped, it is chosen; so does a dial pressed by its value, which draws no dot there", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", media: query }));
    const { element } = bench('d = dial "Station" value: X4 @ 0 0\nn = nights place: d @ 300 0\nb = bars table: n @ 700 0');
    const canvas = element.querySelector(".wb-canvas")!;
    const finger = { pointerType: "touch", pointerId: 4 } as PointerEventInit;
    element.querySelector<HTMLButtonElement>(".wb-work-on")!.click();
    /** The name of an input of a box, on its row, and a point on it 16 pixels in from the input's dot. */
    const onRow = (node: string, kind: string, pin: string) => {
      const row = dot(element, node, pin, "input").closest(".wb-row")!;
      const at = dotAt(element, node, kind, pin, "inputs");
      return { name: row.querySelector(".wb-label") ?? row, at: { clientX: at.clientX + 16, clientY: at.clientY } };
    };
    const stands = (node: string) => ["left", "top"].map((side) => element.querySelector<HTMLElement>(`.wb-node[data-node="${node}"]`)!.style.getPropertyValue(side));
    const chosen = () => [...element.querySelectorAll(".wb-node.selected")].map((node) => node.getAttribute("data-node"));
    const dragged = ({ name, at }: ReturnType<typeof onRow>) => {
      const to = { clientX: at.clientX + 80, clientY: at.clientY + 150 };
      name.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0, ...at, ...finger } as PointerEventInit));
      canvas.dispatchEvent(new Pointer("pointermove", { bubbles: true, ...to, ...finger } as PointerEventInit));
      canvas.dispatchEvent(new Pointer("pointerup", { bubbles: true, ...to, ...finger } as PointerEventInit));
    };
    dragged(onRow("n", "nights", "place"));
    expect([stands("n"), wires(element).sort(), element.querySelector(".wb-menu")], "Nights dragged by its place").toEqual([["380px", "150px"], ["b.table", "n.place"], null]);
    const from = onRow("n", "nights", "from");
    tap(element, from.name, from.at, finger);
    expect([chosen(), holding(element)], "Nights tapped on its from").toEqual([["n"], false]);
    dragged(onRow("d", "dial", "value"));
    expect([stands("d"), wires(element).sort(), element.querySelector(".wb-menu")], "the dial dragged by its value").toEqual([["80px", "150px"], ["b.table", "n.place"], null]);
  });

  /**
   * What the review of the two presses found at a desk: a dot stands half
   * outside its box, and with a dot held, a click on the outer half of a lit
   * one, the brightest marks on the canvas then, fell on the canvas or on a
   * wire, and let the dot held go without a word.
   */
  it("takes a press beside a dot of a box, with one held, on the canvas or on a wire, as a press on that box, as it takes one on the half of the dot inside it; and one beside where a dial draws no dot, as a press on empty space", () => {
    const { element, kept } = bench("n = nights @ 0 0\nm = nights @ 0 300\nb = bars table: m @ 400 0\nc = bars @ 400 300");
    const beside = (node: string) => {
      const at = dotAt(element, node, "bars", "table", "inputs");
      return { clientX: at.clientX - 3, clientY: at.clientY };
    };
    const hold = () => tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
    hold();
    tap(element, element.querySelector(".wb-canvas")!, beside("c"));
    expect([holding(element), wires(element).sort(), status(element)], "on the canvas").toEqual([false, ["b.table", "c.table"], "Bars' “table” now reads Nights."]);
    expect(kept.at(-1)).toMatch(/^c = bars table: n\b/m);
    hold();
    tap(element, [...element.querySelectorAll<SVGElement>(".wb-wire-hit")].find((hit) => hit.dataset["to"] === "b\u0000table")!, beside("b"));
    expect([holding(element), status(element)], "on the wire into it").toEqual([false, "Bars' “table” now reads Nights."]);
    expect(kept.at(-1)).toMatch(/^b = bars table: n\b/m);

    const other = bench('n = nights @ 0 0\nd = dial "From" value: 2000 @ 400 0').element;
    tap(other, dot(other, "n", "table"), dotAt(other, "n", "nights", "table"));
    const none = dotAt(other, "d", "dial", "value", "inputs");
    tap(other, other.querySelector(".wb-canvas")!, { clientX: none.clientX - 3, clientY: none.clientY });
    expect([holding(other), status(other)], "beside where a dial draws no dot").toEqual([false, workbenchSaid.begin.hand]);
  });

  /*
   * What the review of the two presses found no test holding: each line
   * broken alone, every test stayed green.
   */

  it("tells a press from a drag by how far it wandered before it was let go, 10 pixels for a finger, which shakes, and 4 for a mouse: a dot held by a tap 7 pixels off, and a box pressed so with a dot held reading it, but a mouse's press as far off is a drag", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", media: query }));
    const { element } = bench("n = nights @ 0 0\nb = bars @ 400 0");
    const canvas = element.querySelector(".wb-canvas")!;
    element.querySelector<HTMLButtonElement>(".wb-work-on")!.click();
    /** A press on something, at a point, let go 7 pixels to the left of it. */
    const wandered = (target: Element, at: { clientX: number; clientY: number }, extra: PointerEventInit) => {
      const off = { clientX: at.clientX - 7, clientY: at.clientY };
      target.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0, ...at, ...extra } as PointerEventInit));
      canvas.dispatchEvent(new Pointer("pointermove", { bubbles: true, ...off, ...extra } as PointerEventInit));
      canvas.dispatchEvent(new Pointer("pointerup", { bubbles: true, ...off, ...extra } as PointerEventInit));
    };
    const at = dotAt(element, "n", "nights", "table");
    wandered(dot(element, "n", "table"), at, { pointerType: "mouse", pointerId: 1 });
    expect([holding(element), element.querySelector(".wb-menu"), wires(element)], "a mouse, whose wire let go by its own dot goes nowhere").toEqual([false, null, []]);
    const finger = { pointerType: "touch", pointerId: 4 } as PointerEventInit;
    wandered(dot(element, "n", "table"), at, finger);
    expect(holding(element), "a finger").toBe(true);
    const bars = element.querySelector<HTMLElement>('.wb-node[data-node="b"]')!;
    wandered(bars.querySelector(".wb-title")!, { clientX: 400 + 20, clientY: 10 }, finger);
    expect([holding(element), wires(element), status(element)], "a box pressed by a finger, with a dot held").toEqual([false, ["b.table"], "Bars' “table” now reads Nights."]);
  });

  it("under fingers, finds the dot a wire is dragged to as far off as a tap finds one, a fingertip", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", media: query }));
    const { element } = bench("n = nights @ 0 0\nb = bars @ 400 0");
    const canvas = element.querySelector(".wb-canvas")!;
    const finger = { pointerType: "touch", pointerId: 4 } as PointerEventInit;
    element.querySelector<HTMLButtonElement>(".wb-work-on")!.click();
    const into = dotAt(element, "b", "bars", "table", "inputs");
    // Beside the box, as a finger lets go short of a dot; a row lower is another input's, which a finger let go there would want.
    const near = { clientX: into.clientX - 20, clientY: into.clientY };
    dot(element, "n", "table").dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0, ...dotAt(element, "n", "nights", "table"), ...finger } as PointerEventInit));
    canvas.dispatchEvent(new Pointer("pointermove", { bubbles: true, ...near, ...finger } as PointerEventInit));
    canvas.dispatchEvent(new Pointer("pointerup", { bubbles: true, ...near, ...finger } as PointerEventInit));
    expect([wires(element), element.querySelector(".wb-menu"), status(element)], "let go 20 pixels from the dot").toEqual([["b.table"], null, "Wired: table of Nights into table of Bars."]);
  });

  it("lets go of what it holds when the whole window is given back, by the browser's Back too", async () => {
    const { element } = bench("n = nights @ 0 0\nb = bars @ 400 0");
    element.querySelector<HTMLButtonElement>(".wb-full-button")!.click();
    tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
    expect(holding(element)).toBe(true);
    const back = travelled();
    window.history.back();
    await back;
    expect([element.classList.contains("full"), holding(element), lit(element)]).toEqual([false, false, []]);
  });

  it("lets go of what it holds when another blueprint is opened, or written by an agent, though the node it is on stands in it too", () => {
    const ONE = anExample("n = nights @ 0 0\nb = bars @ 400 0", "One");
    const TWO = anExample("n = nights @ 0 0\nc = bars @ 400 300", "Two");
    const { workbench, element } = bench([ONE, TWO]);
    const hold = () => tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
    hold();
    workbench.open(TWO);
    expect([holding(element), lit(element)], "another opened").toEqual([false, []]);
    hold();
    workbench.ask(ONE.text);
    expect([holding(element), lit(element)], "one written by an agent").toEqual([false, []]);
  });

  it("lets go of what it holds when the menu of kinds opens, from ＋ Node pressed with the keyboard too, which presses nothing on the page", () => {
    const { element } = bench("n = nights @ 0 0\nb = bars @ 400 0");
    tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
    element.querySelector<HTMLButtonElement>(".wb-add")!.click();
    expect([element.querySelector(".wb-menu") !== null, holding(element), lit(element)]).toEqual([true, false, []]);
  });

  it("lets go of what it holds once its node is gone, taken back by Undo pressed with the keyboard, which presses nothing on the page", () => {
    const { element } = bench("n = nights @ 0 0");
    element.querySelector<HTMLButtonElement>(".wb-add")!.click();
    element.querySelector<HTMLElement>('.wb-menu [data-kind="keep"]')!.click();
    const added = element.querySelector<HTMLElement>(".wb-node.selected")!.dataset["node"]!;
    tap(element, dot(element, added, "table"), dotAt(element, added, "keep", "table"));
    expect(holding(element)).toBe(true);
    element.querySelector<HTMLButtonElement>('.wb-bar button[title^="Undo"]')!.click();
    expect([element.querySelector(`.wb-node[data-node="${added}"]`), holding(element), lit(element)]).toEqual([null, false, []]);
  });

  it("asks which input inside the part of the canvas seen, however near its edge the box pressed stands", () => {
    const { element } = bench('a = nights "Hours" @ 0 0\nb = nights @ 0 100\nj = join left: a @ 300 380');
    sized(element, 360, 480);
    tap(element, dot(element, "b", "table"), dotAt(element, "b", "nights", "table"));
    onBox(element, "j");
    const which = element.querySelector<HTMLElement>(".wb-which")!;
    const [left, top] = [which.style.left, which.style.top].map(Number.parseFloat) as [number, number];
    // As its stylesheet draws it: 15rem across, its words, and each of its two answers a fingertip tall.
    expect([left >= 4 && left + 240 <= 360 - 4, top >= 4 && top + 52 + 2 * 46 <= 480], `at ${left}, ${top}`).toEqual([true, true]);
  });

  it("holds next no statistic that takes a table and gives one, as a histogram does, which makes a table of its own: only a step that gives on what it is handed", () => {
    const { element } = bench("n = nights @ 0 0\nh = histogram @ 400 0\nb = bars @ 800 0");
    tap(element, dot(element, "n", "table"), dotAt(element, "n", "nights", "table"));
    onBox(element, "h");
    expect([holding(element), wires(element), status(element)]).toEqual([false, ["h.table"], "Histogram's “table” now reads Nights."]);
  });

  /** The stylesheet's rules under a coarse pointer, each with what it says. */
  const coarseRules = () => {
    // Not from import.meta.url: in a page made by jsdom, Vite makes new URL(…, import.meta.url) an address on the page, which node's files refuse.
    const sheet = readFileSync(join(__dirname, "workbench.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const coarse = [...sheet.matchAll(/@media \(pointer: coarse\) \{([\s\S]*?)\n\}/g)].map(([, rules = ""]) => rules).join("\n");
    return [...coarse.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector = "", body = ""]) => ({ selectors: selector.trim().split(/,\s*/), body }));
  };
  /** A bench standing on the site's page, as every bench does, whose stylesheet names it so. */
  const onThePage = (text: string) => {
    const { element } = bench(text);
    const page = document.createElement("div");
    page.className = "app";
    element.replaceWith(page);
    page.append(element);
    return element;
  };

  it("gives an input's dot, under fingers, only the half of its reach that stands outside its box, whose rows are the box's to drag and to choose by; an output's dot the whole of it", () => {
    const element = onThePage("n = nights @ 0 0");
    const rules = coarseRules();
    /** How the reach of a dot is clipped, by every rule that draws it. */
    const clipOf = (pin: Element) =>
      rules.filter((rule) => rule.selectors.some((selector) => selector.endsWith("::after") && pin.matches(selector.slice(0, -"::after".length)))).flatMap((rule) => [...rule.body.matchAll(/clip-path:\s*([^;]+);/g)].map(([, value = ""]) => value.trim()));
    // Its dot's middle is on the box's left edge: what stands right of it is the box's.
    expect(clipOf(dot(element, "n", "place", "input")), "an input's").toEqual(["inset(0 50% 0 0)"]);
    expect(clipOf(dot(element, "n", "table")), "an output's").toEqual([]);
  });

  /**
   * Under fingers a node's fields are lifted over the reach of its own dots,
   * so that a field is pressed where it is drawn. The review found them
   * lifted over every other node too: a node drawn over another showed that
   * one's fields through it, and a tap on them opened the other's.
   */
  it("lifts a node's fields over the reach of its own dots under fingers, and over nothing of any node drawn over it: each node a layer of its own", () => {
    const element = onThePage("n = nights @ 0 0\nm = nights @ 40 30");
    const rules = coarseRules();
    const lifted = rules.filter((rule) => /z-index:/.test(rule.body)).flatMap((rule) => rule.selectors.filter((selector) => [...element.querySelectorAll(selector)].some((found) => found.closest(".wb-node") !== null)));
    expect(lifted.length, "something in a node lifted").toBeGreaterThan(0);
    const node = element.querySelector('.wb-node[data-node="n"]')!;
    expect(rules.filter((rule) => /isolation:\s*isolate;/.test(rule.body) && rule.selectors.some((selector) => node.matches(selector))).length, "a node, a layer of its own").toBe(1);
  });
});

describe("a wire chosen", () => {
  it("says what Delete does with it, while nothing else has been done since it was chosen", () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
    chooseWire(element, "bars\u0000table");
    expect(status(element)).toBe(workbenchSaid.wireChosen);
    key(element.querySelector(".wb-canvas")!, "Delete");
    expect([element.querySelectorAll(".wb-wire").length, status(element)]).toEqual([0, "The wire into table of Bars taken away. Undo brings it back."]);
  });

  it("is let go of once Undo has taken it away, though another wire comes out of the same output into an input of the same name: the line says what Undo did, and Delete then takes nothing, Redo still bringing the wire back", () => {
    const { element } = bench("n = nights @ 0 0\nbars @ 400 0\nalso = bars table: n @ 400 300");
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector('.wb-node[data-node="n"] .wb-pin[data-side="output"]')!, pinPoint(element, "n", "table", "outputs"));
    release(canvas, pinPoint(element, "bars", "table", "inputs"));
    chooseWire(element, "bars\u0000table");
    key(canvas, "z", { ctrlKey: true });
    expect([element.querySelectorAll(".wb-wire").length, element.querySelector(".wb-wire.chosen"), status(element)]).toEqual([1, null, workbenchSaid.undone("Nights wired into Bars")]);
    key(canvas, "Delete");
    expect([status(element), can(element, "Undo"), can(element, "Redo")], "Delete did nothing").toEqual([workbenchSaid.undone("Nights wired into Bars"), false, true]);
    key(canvas, "z", { ctrlKey: true, shiftKey: true });
    expect(element.querySelectorAll(".wb-wire").length).toBe(2);
  });

  it("is let go of once a node is chosen in its place: an input put on the board, or a node added from the menu, says so, and Delete takes that node away", async () => {
    const { element } = bench("n = nights @ 400 0\nbars table: n @ 800 0");
    await settle();
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    chooseWire(element, "bars\u0000table");
    (element.querySelector('.wb-node[data-node="n"] .wb-promote') as HTMLButtonElement).click();
    expect([status(element), element.querySelector(".wb-wire.chosen")], "a dial put on the board").toEqual([workbenchSaid.dialled("from"), null]);
    chooseWire(element, "bars\u0000table");
    canvas.focus();
    key(canvas, " ");
    const search = element.querySelector<HTMLInputElement>(".wb-menu input")!;
    search.value = "trend";
    search.dispatchEvent(new Event("input"));
    key(search, "Enter");
    expect([status(element), element.querySelector(".wb-wire.chosen")], "a node added from the menu").toEqual(["Trend added.", null]);
    key(canvas, "Delete");
    const into = [...element.querySelectorAll(".wb-wire-hit")].map((hit) => hit.getAttribute("data-to"));
    expect([element.querySelector('.wb-node[data-node="trend"]'), into.includes("bars\u0000table")]).toEqual([null, true]);
  });

  it("gives way to whatever is done while it is chosen: a link copied says so", async () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
    chooseWire(element, "bars\u0000table");
    (element.querySelector('button[title^="Copy a link"]') as HTMLButtonElement).click();
    await settle();
    expect([status(element), element.querySelector(".wb-wire.chosen")]).toEqual([workbenchSaid.linkCopied, expect.anything()]);
  });
});

describe("what a hand held in one blueprint, once another is opened or written by an agent", () => {
  const ONE = anExample('place = dial "Station" value: X4 @ 0 0\nn = nights place: place @ 300 0\nbars "Nights a year" table: n @ 700 0', "One");
  const TWO = anExample('place = dial "Station" value: X4 @ 0 0\nn = nights place: place @ 300 0', "Two");

  it("lets go of a wire chosen in the last one: Delete takes nothing from the one opened next", () => {
    const { workbench, element } = bench([ONE, TWO]);
    chooseWire(element, "n\u0000place");
    expect(element.querySelector(".wb-wire.chosen")).not.toBeNull();
    workbench.open(TWO);
    key(element.querySelector(".wb-canvas")!, "Delete");
    expect(element.querySelectorAll(".wb-wire").length).toBe(1);
  });

  it("lets go of the nodes chosen in the last one, and puts away what was open over it: the menu, a look at an output, a panel — the text, the help, the examples", async () => {
    for (const [button, panel] of [
      ['button[title^="The blueprint as text"]', ".wb-text"],
      [".wb-help-button", ".wb-help"],
      [".wb-examples-button", ".wb-examples"],
    ] as const) {
      const { workbench, element } = bench([ONE, TWO]);
      await settle();
      const canvas = element.querySelector(".wb-canvas")!;
      press(element.querySelector('.wb-node[data-node="n"] .wb-head')!, { clientX: 320, clientY: 10 });
      release(canvas, { clientX: 320, clientY: 10 });
      (element.querySelector('.wb-node[data-node="n"] .wb-peek') as HTMLButtonElement).click();
      (element.querySelector(button) as HTMLButtonElement).click();
      key(canvas, " ");
      const held = [".wb-node.selected", ".wb-menu", ".wb-peek-panel", panel];
      const open = () => held.filter((selector) => element.querySelector(selector) !== null);
      expect(open()).toEqual(held);
      workbench.open(TWO);
      expect(open(), panel).toEqual([]);
    }
  });

  it("lets go of a wire being drawn, or a rectangle being dragged, when an agent writes one: no pin is left lit, nothing said of where the wire would go, and no rectangle drawn", () => {
    const { workbench, element } = bench([ONE]);
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector('.wb-node[data-node="n"] .wb-pin[data-side="output"]')!, { clientX: 300 + NODE.width, clientY: 40 });
    move(canvas, { clientX: 500, clientY: 300 });
    expect(element.querySelectorAll(".wb-pin.fits").length).toBeGreaterThan(0);
    expect(element.querySelector(".wb-pointed")?.textContent).toBe("Let go on a pin to wire it, or in empty space to choose what comes next.");
    workbench.ask(TWO.text);
    expect([canvas.classList.contains("wiring"), element.querySelectorAll(".wb-pin.fits, .wb-pin.held").length, element.querySelector(".wb-pointed")?.textContent]).toEqual([false, 0, ""]);
    release(canvas, { clientX: 500, clientY: 300 });
    press(canvas, { clientX: -10, clientY: -10 }, { shiftKey: true });
    move(canvas, { clientX: 400, clientY: 400 });
    expect(element.querySelector<HTMLElement>(".wb-marquee")?.hidden).toBe(false);
    workbench.ask(ONE.text);
    expect(element.querySelector<HTMLElement>(".wb-marquee")?.hidden).toBe(true);
  });

  it("puts away what was open over it once it stops, as when the page it stands on goes", async () => {
    const { workbench, element } = bench([ONE, TWO]);
    await settle();
    (element.querySelector('.wb-node[data-node="n"] .wb-peek') as HTMLButtonElement).click();
    (element.querySelector(".wb-examples-button") as HTMLButtonElement).click();
    key(element.querySelector(".wb-canvas")!, " ");
    workbench.stop();
    expect([".wb-menu", ".wb-peek-panel", ".wb-examples"].filter((selector) => element.querySelector(selector) !== null)).toEqual([]);
  });

  it("does so when an agent writes one too, and a node being dragged when it came is not dragged back into it", () => {
    const { workbench, element } = bench([ONE]);
    const canvas = element.querySelector(".wb-canvas")!;
    chooseWire(element, "n\u0000place");
    workbench.ask(TWO.text);
    key(canvas, "Delete");
    expect(element.querySelectorAll(".wb-wire").length).toBe(1);
    press(element.querySelector('.wb-node[data-node="n"] .wb-head')!, { clientX: 320, clientY: 10 });
    move(canvas, { clientX: 370, clientY: 40 });
    workbench.ask("x = nights @ 500 500");
    move(canvas, { clientX: 420, clientY: 80 });
    release(canvas, { clientX: 420, clientY: 80 });
    expect([...element.querySelectorAll<HTMLElement>(".wb-node")].map((node) => [node.dataset["node"], node.style.left, node.style.top])).toEqual([["x", "500px", "500px"]]);
  });
});

describe("the keyboard on the canvas", () => {
  it("lets Tab and Shift+Tab move on from the canvas, as anywhere on the web, and opens nothing", () => {
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    canvas.focus();
    expect(taken(canvas, "Tab")).toBe(false);
    expect(taken(canvas, "Tab", { shiftKey: true })).toBe(false);
    expect(element.querySelector(".wb-menu")).toBeNull();
  });

  it("opens the menu of kinds on the space bar or on A, the keyboard in its search; Escape there gives the keyboard back to the canvas", () => {
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    canvas.focus();
    expect(taken(canvas, " ")).toBe(true);
    expect(document.activeElement).toBe(element.querySelector(".wb-menu input"));
    key(document.activeElement!, "Escape");
    expect(element.querySelector(".wb-menu")).toBeNull();
    expect(document.activeElement).toBe(canvas);
    key(canvas, "a");
    expect(document.activeElement).toBe(element.querySelector(".wb-menu input"));
  });

  it("keeps the keyboard in its menu when the menu is pressed away from its search: the space bar and A typed next open no other menu, Escape closes it, and Tab closes it and moves on", () => {
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    canvas.focus();
    key(canvas, " ");
    const menu = element.querySelector(".wb-menu");
    pressAsABrowserDoes(menu!.querySelector(".wb-menu-about")!);
    key(document.activeElement!, "a");
    key(document.activeElement!, " ");
    expect(element.querySelectorAll(".wb-menu").length).toBe(1);
    expect(element.querySelector(".wb-menu")).toBe(menu);
    key(document.activeElement!, "Escape");
    expect(element.querySelector(".wb-menu")).toBeNull();
    expect(document.activeElement).toBe(canvas);
    key(canvas, " ");
    expect(taken(document.activeElement!, "Tab")).toBe(false);
    expect(element.querySelector(".wb-menu")).toBeNull();
  });

  it("gives the keyboard back to the button its menu was asked for with, once the menu is put away; once a node is added from it, to the canvas, where the node stands, chosen", () => {
    const { element } = bench("n = nights @ 0 0");
    const add = element.querySelector<HTMLButtonElement>(".wb-add")!;
    add.focus();
    add.click();
    key(document.activeElement!, "Escape");
    expect(document.activeElement).toBe(add);
    add.click();
    key(document.activeElement!, "Enter");
    expect(element.querySelectorAll(".wb-node").length).toBe(2);
    expect(element.querySelectorAll(".wb-node.selected").length).toBe(1);
    expect(document.activeElement).toBe(element.querySelector(".wb-canvas"));
  });

  it("keeps the keyboard on the bench when what it was on is hidden or taken away: Escape on an offer of what comes next, Delete on a node's pen", async () => {
    const { element } = bench("n = nights @ 0 0\nm = nights @ 0 300");
    await settle();
    const canvas = element.querySelector(".wb-canvas")!;
    const chooseN = () => {
      press(element.querySelector('.wb-node[data-node="n"] .wb-head')!, { clientX: 20, clientY: 10 });
      release(canvas, { clientX: 20, clientY: 10 });
    };
    chooseN();
    const offer = element.querySelector<HTMLButtonElement>(".wb-next button")!;
    offer.focus();
    key(offer, "Escape");
    expect(element.querySelector(".wb-node.selected"), "let go").toBeNull();
    expect(document.activeElement?.closest("[hidden]"), "the keyboard on what is hidden").toBeNull();
    expect(element.contains(document.activeElement), "the keyboard on the bench").toBe(true);
    chooseN();
    const pen = element.querySelector<HTMLButtonElement>('.wb-node[data-node="n"] .wb-rename')!;
    pen.focus();
    key(pen, "Delete");
    expect(element.querySelector('.wb-node[data-node="n"]'), "taken away").toBeNull();
    expect(element.contains(document.activeElement), "the keyboard on the bench").toBe(true);
  });

  it("never scrolls: what the browser scrolls into view, as the keyboard reaches a node out of sight, the camera is moved to instead, which a hand's press is read through", () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    const world = element.querySelector<HTMLElement>(".wb-world")!;
    const translation = () => (/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(world.style.transform) ?? []).slice(1, 3).map(Number);
    const [x = 0, y = 0] = translation();
    canvas.scrollLeft = 120;
    canvas.scrollTop = 40;
    canvas.dispatchEvent(new Event("scroll"));
    expect([canvas.scrollLeft, canvas.scrollTop], "scrolled back").toEqual([0, 0]);
    expect(translation(), "the camera moved as far").toEqual([x - 120, y - 40]);
  });

  it("renames a node by its pen pressed with a pointer: the press is no drag of the node, which would take the pointer from the pen and draw the pen anew, so that the click a browser makes of it would reach no pen", () => {
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    const taken: number[] = [];
    canvas.setPointerCapture = (pointer: number) => void taken.push(pointer);
    const pen = element.querySelector<HTMLButtonElement>('.wb-node[data-node="n"] .wb-rename')!;
    pressAsABrowserDoes(pen);
    expect([taken.length, pen.isConnected], "the pointer left with the pen, and the pen where it was").toEqual([0, true]);
    expect(element.querySelector('.wb-node[data-node="n"] .wb-title')?.getAttribute("contenteditable"), "its name written in place").toBe("true");
  });

  it("renames a node by a double press on its title, which a browser says to the canvas that took the pointer, and opens no menu of what to add for it, nor for one anywhere else on a node", () => {
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    const node = () => element.querySelector<HTMLElement>('.wb-node[data-node="n"]')!;
    const at = { clientX: Number.parseFloat(node().style.left) + 20, clientY: Number.parseFloat(node().style.top) + 10 };
    // Twice pressed, and let go where the canvas has the pointer; then the double-click, where a browser sends it.
    const doublePressed = (target: () => Element) => {
      for (const _ of [1, 2]) {
        press(target(), at);
        release(canvas, at);
      }
      canvas.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, ...at }));
    };
    doublePressed(() => node().querySelector(".wb-foot")!);
    expect([element.querySelector(".wb-menu"), node().querySelector(".wb-title")?.getAttribute("contenteditable")], "on its foot").toEqual([null, null]);
    doublePressed(() => node().querySelector(".wb-title")!);
    expect([element.querySelector(".wb-menu"), node().querySelector(".wb-title")?.getAttribute("contenteditable")], "on its title").toEqual([null, "true"]);
  });

  it("presses a button inside the canvas with the space bar, as anywhere, and opens no menu for it", () => {
    const { element } = bench("n = nights @ 0 0");
    const rename = element.querySelector<HTMLButtonElement>('.wb-node[data-node="n"] .wb-rename')!;
    rename.focus();
    expect(taken(rename, " ")).toBe(false);
    expect(element.querySelector(".wb-menu")).toBeNull();
  });

  it("lets go of the chosen node on Escape before it leaves full screen, which the next Escape does", async () => {
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector(".wb-canvas")!;
    (element.querySelector(".wb-full-button") as HTMLButtonElement).click();
    press(element.querySelector(".wb-head")!, { clientX: 20, clientY: 10 });
    release(canvas, { clientX: 20, clientY: 10 });
    expect(element.querySelector(".wb-node.selected")).not.toBeNull();
    key(canvas, "Escape");
    expect(element.querySelector(".wb-node.selected")).toBeNull();
    expect(element.classList.contains("full")).toBe(true);
    const back = travelled();
    key(canvas, "Escape");
    await back;
    expect(element.classList.contains("full")).toBe(false);
  });

  it("lets go of a chosen wire on Escape, so that Delete then takes nothing", () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
    const canvas = element.querySelector(".wb-canvas")!;
    const hit = element.querySelector<SVGElement>(".wb-wire-hit")!;
    hit.dispatchEvent(new Pointer("pointerdown", { bubbles: true, button: 0 }));
    hit.dispatchEvent(new Pointer("pointerup", { bubbles: true, button: 0 }));
    expect(element.querySelector(".wb-wire.chosen")).not.toBeNull();
    expect(taken(canvas, "Escape")).toBe(true);
    expect(element.querySelector(".wb-wire.chosen")).toBeNull();
    key(canvas, "Delete");
    expect(element.querySelectorAll(".wb-wire").length).toBe(1);
  });

  it("leaves every key typed into a field on a node to the field: the space bar, A, F, Delete and Backspace are the field's, not the canvas's", () => {
    const { element } = bench("n = nights @ 0 0");
    const canvas = element.querySelector(".wb-canvas")!;
    press(element.querySelector(".wb-head")!, { clientX: 20, clientY: 10 });
    release(canvas, { clientX: 20, clientY: 10 });
    for (const field of element.querySelectorAll<HTMLElement>('.wb-node[data-node="n"] .wb-edit input, .wb-node[data-node="n"] .wb-edit select')) {
      field.focus();
      for (const name of [" ", "a", "f", "Delete", "Backspace"]) expect(taken(field, name), `${name} in ${field.tagName}`).toBe(false);
    }
    expect([element.querySelectorAll(".wb-node").length, element.querySelector(".wb-menu")]).toEqual([1, null]);
  });

  it("does a key pressed while a node is dragged to the blueprint as it is, and stops the drag there: what Delete took away, or Ctrl+Z undid, is not written back when the node is let go", () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
    const canvas = element.querySelector(".wb-canvas")!;
    const nodes = () => [...element.querySelectorAll(".wb-node")].map((node) => node.getAttribute("data-node"));
    press(element.querySelector('.wb-node[data-node="bars"] .wb-head')!, { clientX: 420, clientY: 10 });
    move(canvas, { clientX: 470, clientY: 60 });
    key(canvas, "Delete");
    move(canvas, { clientX: 520, clientY: 110 });
    release(canvas, { clientX: 520, clientY: 110 });
    expect(nodes(), "taken away by Delete").toEqual(["n"]);
    press(element.querySelector('.wb-node[data-node="n"] .wb-head')!, { clientX: 20, clientY: 10 });
    move(canvas, { clientX: 70, clientY: 60 });
    key(canvas, "z", { ctrlKey: true });
    move(canvas, { clientX: 120, clientY: 110 });
    release(canvas, { clientX: 120, clientY: 110 });
    expect(nodes(), "brought back by Ctrl+Z").toEqual(["n", "bars"]);
    const n = element.querySelector<HTMLElement>('.wb-node[data-node="n"]')!;
    expect([n.style.left, n.style.top], "where it was").toEqual(["0px", "0px"]);
  });

  it("does a key pressed while a rectangle is dragged to what is chosen by then, and draws the rectangle no more: Delete takes out what it touched, with what was chosen before it was drawn", () => {
    const { element } = bench("a = nights @ 0 0\nb = nights @ 0 200\nc = nights @ 600 0");
    const canvas = element.querySelector(".wb-canvas")!;
    chooseNode(element, "c");
    press(canvas, { clientX: -10, clientY: 190 }, { shiftKey: true });
    move(canvas, { clientX: NODE.width + 20, clientY: 400 });
    key(canvas, "Delete");
    expect(element.querySelector<HTMLElement>(".wb-marquee")?.hidden, "the rectangle").toBe(true);
    release(canvas, { clientX: NODE.width + 20, clientY: 400 });
    expect([...element.querySelectorAll(".wb-node")].map((node) => node.getAttribute("data-node"))).toEqual(["a"]);
  });

  it("stops what a hand is doing on Escape, and only that: a node dragged goes back where it was, still chosen; a rectangle dragged gives back what it took in; full screen stays", () => {
    const { element } = bench("a = nights @ 0 0\nb = nights @ 0 200");
    const canvas = element.querySelector(".wb-canvas")!;
    (element.querySelector(".wb-full-button") as HTMLButtonElement).click();
    press(element.querySelector('.wb-node[data-node="a"] .wb-head')!, { clientX: 20, clientY: 10 });
    move(canvas, { clientX: 120, clientY: 110 });
    expect(taken(canvas, "Escape")).toBe(true);
    release(canvas, { clientX: 120, clientY: 110 });
    const a = element.querySelector<HTMLElement>('.wb-node[data-node="a"]')!;
    expect([a.style.left, a.style.top, a.classList.contains("selected")]).toEqual(["0px", "0px", true]);
    press(canvas, { clientX: -10, clientY: 190 }, { shiftKey: true });
    move(canvas, { clientX: NODE.width + 20, clientY: 400 });
    expect(element.querySelectorAll(".wb-node.selected").length).toBe(2);
    expect(taken(canvas, "Escape")).toBe(true);
    expect([...element.querySelectorAll(".wb-node.selected")].map((node) => node.getAttribute("data-node"))).toEqual(["a"]);
    expect(element.querySelector<HTMLElement>(".wb-marquee")?.hidden).toBe(true);
    release(canvas, { clientX: NODE.width + 20, clientY: 400 });
    expect(element.classList.contains("full")).toBe(true);
  });
});

describe("the keyboard anywhere on the bench", () => {
  const chosen = (element: HTMLElement, node: string) => {
    press(element.querySelector(`.wb-node[data-node="${node}"] .wb-head`)!, { clientX: 420, clientY: 10 });
    release(element.querySelector(".wb-canvas")!, { clientX: 420, clientY: 10 });
  };

  it("answers the canvas's keys pressed on its bar, where a press on a button left the keyboard: Delete takes the chosen node away, Ctrl+Z brings it back, A opens the menu of kinds", () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
    chosen(element, "bars");
    const tidy = element.querySelector<HTMLButtonElement>('.wb-bar button[title^="Tidy"]')!;
    tidy.focus();
    tidy.click();
    expect(taken(tidy, "Delete")).toBe(true);
    expect(element.querySelectorAll(".wb-node").length).toBe(1);
    key(document.activeElement!, "z", { ctrlKey: true });
    expect(element.querySelectorAll(".wb-node").length).toBe(2);
    key(document.activeElement!, "a");
    expect(element.querySelector(".wb-menu")).not.toBeNull();
  });

  it("lets go of the chosen node on Escape pressed on its bar in full screen, before it leaves full screen, which the next Escape does", async () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
    const full = element.querySelector<HTMLButtonElement>(".wb-full-button")!;
    full.focus();
    full.click();
    chosen(element, "bars");
    const tidy = element.querySelector<HTMLButtonElement>('.wb-bar button[title^="Tidy"]')!;
    tidy.focus();
    key(tidy, "Escape");
    expect([element.querySelector(".wb-node.selected"), element.classList.contains("full")]).toEqual([null, true]);
    const back = travelled();
    key(tidy, "Escape");
    await back;
    expect(element.classList.contains("full")).toBe(false);
  });

  it("answers its keys still when it stands in a dialog of the page, or is one itself, as on the whole window it is to be: the dialog is not a panel of its own", () => {
    const { element } = bench("n = nights @ 0 0\nbars table: n @ 400 0");
    const canvas = element.querySelector(".wb-canvas")!;
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    document.body.append(dialog);
    dialog.append(element);
    chosen(element, "bars");
    expect(taken(canvas, "Delete"), "in a dialog").toBe(true);
    expect(element.querySelectorAll(".wb-node").length).toBe(1);
    element.setAttribute("role", "dialog");
    expect(taken(canvas, "z", { ctrlKey: true }), "a dialog itself").toBe(true);
    expect(element.querySelectorAll(".wb-node").length).toBe(2);
  });

  it("leaves the keyboard on a dial of the board on Escape, the canvas maybe a screen away: in the page Escape there lets go of nothing; on the whole window it goes on to the node chosen, and then the window", async () => {
    const { element } = bench('place = dial "Station" value: X4 @ 0 0\nn = nights place: place @ 300 0');
    const canvas = element.querySelector<HTMLElement>(".wb-canvas")!;
    press(element.querySelector('.wb-node[data-node="n"] .wb-head')!, { clientX: 320, clientY: 10 });
    release(canvas, { clientX: 320, clientY: 10 });
    const dial = element.querySelector<HTMLElement>(".wb-board select, .wb-board input")!;
    const chosen = () => element.querySelector('.wb-node[data-node="n"]')?.classList.contains("selected");
    dial.focus();
    key(dial, "Escape");
    expect([document.activeElement === dial, chosen()], "in the page").toEqual([true, true]);
    element.querySelector<HTMLButtonElement>(".wb-full-button")?.click();
    dial.focus();
    key(dial, "Escape");
    expect([document.activeElement === dial, chosen(), element.classList.contains("full")], "on the whole window, the node let go of").toEqual([true, false, true]);
    const back = travelled();
    key(dial, "Escape");
    await back;
    expect(element.classList.contains("full"), "the window given back").toBe(false);
  });

  it("gives the keyboard back to the canvas on Escape in a node's field, in the page as on the whole window: the canvas is where that field is", () => {
    const { element } = bench("n = nights @ 0 0");
    const field = element.querySelector<HTMLElement>('.wb-node[data-node="n"] .wb-edit input')!;
    field.focus();
    key(field, "Escape");
    expect(document.activeElement).toBe(element.querySelector(".wb-canvas"));
  });

  it("still lets the space bar press the button the keyboard is on, in its bar or over its canvas, and leaves the keys typed on its board's dials to them", () => {
    const { element } = bench('place = dial "Station" value: X4 @ 0 0\nn = nights place: place @ 300 0');
    for (const title of ["Tidy", "Fit ", "Zoom in"]) expect(taken(element.querySelector<HTMLButtonElement>(`button[title^="${title}"]`)!, " "), title).toBe(false);
    expect(element.querySelector(".wb-menu")).toBeNull();
    const dial = element.querySelector<HTMLElement>(".wb-board select, .wb-board input");
    expect(dial, "a dial on the board").not.toBeNull();
    for (const name of [" ", "a", "f", "Delete"]) expect(taken(dial!, name), name).toBe(false);
    expect([element.querySelectorAll(".wb-node").length, element.querySelector(".wb-menu")]).toEqual([2, null]);
  });
});
