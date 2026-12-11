// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import { el } from "../../browser/el";
import type { Dial } from "../../blueprint/run/dialsOf";
import { evaluateBlueprint } from "../../blueprint/run/evaluateBlueprint";
import type { Literal } from "../../blueprint/NodeKind";
import { readoutNode } from "../../blueprint/nodes/readoutNode";
import { showTableNode } from "../../blueprint/nodes/showTableNode";
import { parseBlueprint } from "../../blueprint/text/parseBlueprint";
import { renderBoard } from "../../blueprint/still/renderBoard";
import { cardsOf } from "../cardsOf";
import type { RunReport } from "../said/runReportOf";
import { workbenchSaid } from "../said/workbenchSaid";
import { type BoardHands, BoardView } from "./BoardView";

const turned: [string, Literal, boolean][] = [];
const found: string[] = [];
/** The pictures asked how they are worked out. */
const traced: string[] = [];
/** What the board pointed the bench to: a node, or none; the way to a step, as the step and the picture it holds back; and the way to how a picture is worked out, as the picture. */
const pointed: (string | null)[] = [];
const renamed: [string, string][] = [];
/** Undo and Redo, pressed on the board. */
const stepped: string[] = [];
/** A board, its hands told what it asks, or doing what a bench does where it is told to. */
const board = (bench: Partial<BoardHands> = {}) =>
  new BoardView({
    turn: (node, value, done) => turned.push([node, value, done]),
    find: (node) => found.push(node),
    trace: (picture) => traced.push(picture),
    point: (node, holds) => pointed.push(holds === undefined ? node : `${node}, which holds ${holds} back`),
    pointHow: (picture) => pointed.push(`how ${picture} is worked out`),
    rename: (node, title) => renamed.push([node, title]),
    undo: () => stepped.push("undo"),
    redo: () => stepped.push("redo"),
    ...bench,
  });
const station: Dial = { node: "where", label: "Station", value: "WU", editor: { kind: "choice", choices: [{ value: "WU", label: "Badalona" }, { value: "X4", label: "el Raval" }] }, said: "Badalona", targets: [] };
/** A number painted, and a trend that cannot run, which holds it back. */
const NUMBER = (value: number) => ({ html: `<div class="bp-readout"><span class="value">${value}</span></div>`, caption: "along the straight line" });
const TREND = { node: "fit", title: "Trend", kind: "trend", result: { state: "failed" as const, inputs: {}, message: "a trend needs nights for at least two different years, and has only 2004", key: [] } };

describe("the board beside the canvas", () => {
  it("has a control for each dial, which turns it", () => {
    const view = board();
    view.show([station], []);
    const select = view.element.querySelector("select") as HTMLSelectElement;
    expect(view.element.querySelector(".wb-dial-name")?.textContent).toBe("Station");
    select.value = "X4";
    select.dispatchEvent(new Event("change"));
    expect(turned.splice(0)).toEqual([["where", "X4", true]]);
  });

  it("says under a dial what the value chosen is, where it is told, and changes it where it stands as the dial is turned", () => {
    const view = board();
    view.show([{ ...station, about: "in the city's north" }], []);
    const about = view.element.querySelector(".wb-dial-about");
    expect([about?.textContent, about?.hasAttribute("hidden")]).toEqual(["in the city's north", false]);
    view.show([{ ...station, value: "X4", said: "el Raval", about: "in the old town" }], []);
    expect(view.element.querySelector(".wb-dial-about")).toBe(about);
    expect(about?.textContent).toBe("in the old town");
    view.show([station], []);
    expect([about?.textContent, about?.hasAttribute("hidden")], "nothing, where it is told nothing").toEqual(["", true]);
  });

  /** A screen reader on the list heard only Kind of day, torrid nights: what a torrid night is stood under it, tied to nothing. */
  it("describes a dial's control by what it says under it, and by nothing where it says nothing", () => {
    const view = board();
    view.show([{ ...station, about: "in the city's north" }], []);
    const control = () => view.element.querySelector(".wb-dial select");
    const about = view.element.querySelector(".wb-dial-about");
    const describing = (field: Element | null | undefined) => view.element.querySelector(`[id="${field?.getAttribute("aria-describedby") ?? ""}"]`);
    expect(describing(control())).toBe(about);
    view.show([station], []);
    expect(control()?.hasAttribute("aria-describedby")).toBe(false);
    view.show([{ ...station, about: "in the city's north" }, { ...station, node: "other", about: "by the sea" }], []);
    const [first, second] = [...view.element.querySelectorAll(".wb-dial select")].map((each) => describing(each)?.textContent);
    expect([first, second], "each by its own").toEqual(["in the city's north", "by the sea"]);
  });

  it("lets a dial be given a name of its own, written where it stands", () => {
    const view = board();
    view.show([station], []);
    (view.element.querySelector(".wb-rename") as HTMLButtonElement).click();
    const name = view.element.querySelector(".wb-dial-name") as HTMLElement;
    expect(name.getAttribute("contenteditable")).toBe("true");
    name.textContent = "Where it was measured";
    name.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(renamed.splice(0)).toEqual([["where", "Where it was measured"]]);
    expect(name.hasAttribute("contenteditable")).toBe(false);
  });

  it("gives the keyboard back to a dial's pen once its new name is written, or left as it was", () => {
    const view = board();
    document.body.replaceChildren(view.element);
    view.show([station], []);
    const pen = view.element.querySelector(".wb-rename") as HTMLButtonElement;
    const name = view.element.querySelector(".wb-dial-name") as HTMLElement;
    for (const key of ["Escape", "Enter"]) {
      pen.focus();
      pen.click();
      expect(document.activeElement, "while it is written").toBe(name);
      name.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      expect(document.activeElement, `after ${key}`).toBe(pen);
    }
    document.body.replaceChildren();
  });

  it("keeps a dial's control when only its value changed, and shows the value", () => {
    const view = board();
    view.show([station], []);
    const select = view.element.querySelector("select");
    view.show([{ ...station, value: "X4" }], []);
    expect(view.element.querySelector("select")).toBe(select);
    expect((select as HTMLSelectElement).value).toBe("X4");
  });

  it("builds again a dial the keyboard is on once Undo has it turn something else, and leaves the keyboard on it: a slider of months shown summer said NaN", () => {
    const view = board();
    document.body.replaceChildren(view.element);
    const season: Dial = { node: "season", label: "Season", value: 7, editor: { kind: "number", min: 1, max: 12, step: 1 }, said: "7", targets: [] };
    view.show([season], []);
    view.element.querySelector<HTMLInputElement>('input[type="range"]')?.focus();
    view.show([{ ...season, value: "summer", editor: { kind: "choice", choices: [{ value: "winter", label: "winter" }, { value: "summer", label: "summer" }] }, said: "summer" }], []);
    const list = view.element.querySelector("select")!;
    expect([list.value, view.element.querySelector("output"), document.activeElement]).toEqual(["summer", null, list]);
    expect(view.element.querySelectorAll(".wb-dial").length, "one dial still, under its name").toBe(1);
    expect(view.element.querySelector(".wb-dial-name")?.textContent).toBe("Season");
    document.body.replaceChildren();
  });

  it("follows a dial given another name, on its name and its control, the keyboard left where it was", () => {
    const view = board();
    document.body.replaceChildren(view.element);
    view.show([station], []);
    const select = view.element.querySelector("select") as HTMLSelectElement;
    select.focus();
    view.show([{ ...station, label: "Where" }], []);
    expect([view.element.querySelector(".wb-dial-name")?.textContent, view.element.querySelector(".wb-rename")?.getAttribute("aria-label"), view.element.querySelector("select")?.getAttribute("aria-label")]).toEqual(["Where", "Rename Where", "Where"]);
    expect(document.activeElement).toBe(view.element.querySelector("select"));
    document.body.replaceChildren();
  });

  it("shows every picture under its node's title, a title and nothing a reader would have to know to press", () => {
    const view = board();
    view.show([], [{ node: "b", title: "Nights a year", painting: { html: "<svg><rect data-key=\"bar:1\" height=\"3\"></rect></svg>", caption: "nights by year", credits: ["Meteocat."] } }]);
    expect(view.element.querySelector("figcaption")?.textContent).toBe("Nights a year");
    expect(view.element.querySelector("figcaption button"), "the title found the node, for whoever had read that it could").toBeNull();
    expect(view.element.querySelector(".bp-caption")?.textContent).toBe("nights by year");
    expect(view.element.querySelector(".bp-credits")?.textContent).toBe("Source: Meteocat.");
  });

  /**
   * What every reader who tried the blueprints was asked to find, and what
   * the board's title, which they had to be told could be pressed, took them
   * one wire short of: the node that works out what a picture shows.
   */
  it("shows a note as the page did before any script, among the pictures where the blueprint has it, its words under the title given it, and under none where none was given; and no way to how it is worked out, since nothing works out a note", () => {
    const { blueprint } = parseBlueprint('n = nights\nnote "Read me" text: "Turn the station.\\nSee the line move."\nbars "Nights a year" table: n\nquiet = note\naside = note text: "Faint: not measured whole."', aKit);
    const evaluation = evaluateBlueprint(blueprint, aKit, { read: () => "" });
    const still = document.createElement("div");
    still.innerHTML = renderBoard(blueprint, aKit, evaluation, () => "");
    const view = board();
    view.show([], cardsOf(blueprint, aKit, evaluation));
    const parts = (where: Element) => [...where.querySelectorAll(".bp-card")].map((card) => [card.className, ...[...card.children].map((part) => part.className || part.tagName.toLowerCase()).filter((part) => part !== "bp-problem" && part !== "wb-how")].join(" "));
    expect(parts(view.element), "as the page has it").toEqual(parts(still));
    expect(parts(still)).toEqual(["bp-card note figcaption bp-words", "bp-card figcaption bp-painting bp-caption bp-credits", "bp-card note bp-words"]);
    const note = view.element.querySelector('.bp-card.note[data-key="card:note"]');
    expect([note?.querySelector("figcaption")?.textContent, note?.querySelector(".bp-words")?.textContent, note?.querySelector(".wb-how")]).toEqual(["Read me", "Turn the station.\nSee the line move.", null]);
  });

  it("asks under every picture, in words, how it is worked out, and says which picture to whoever hears it; whatever the picture says, and before the blueprint has run", () => {
    const view = board();
    view.show([], [{ node: "b", title: "Nights a year", painting: { html: "<svg></svg>" } }, { node: "r", title: "Each decade", was: NUMBER(20), held: TREND }, { node: "w", title: "Waiting", waiting: true }, { node: "x", title: "Not yet" }]);
    const asked = [...view.element.querySelectorAll<HTMLButtonElement>(".bp-card > button.wb-how")];
    expect(asked.map((button) => [button.textContent, button.getAttribute("aria-label")])).toEqual([
      ["How is this worked out?", "Nights a year: how is this worked out?"],
      ["How is this worked out?", "Each decade: how is this worked out?"],
      ["How is this worked out?", "Waiting: how is this worked out?"],
      ["How is this worked out?", "Not yet: how is this worked out?"],
    ]);
    asked[1]?.click();
    expect([traced.splice(0), found.splice(0)]).toEqual([["r"], []]);
  });

  it("marks the picture asked how it is worked out, while the bench says it is, and no other", () => {
    const view = board();
    const cards = [
      { node: "b", title: "Bars", painting: { html: "<svg></svg>" } },
      { node: "r", title: "Each decade", painting: NUMBER(20) },
    ];
    view.show([], cards, "r");
    expect([...view.element.querySelectorAll(".bp-card")].map((card) => card.className)).toEqual(["bp-card", "bp-card traced"]);
    view.show([], cards);
    expect([...view.element.querySelectorAll(".bp-card")].map((card) => card.className)).toEqual(["bp-card", "bp-card"]);
  });

  it("lights the node a dial or a picture comes from, while it is pointed at", () => {
    const view = board();
    view.show([station], [{ node: "b", title: "Bars", painting: { html: "<svg></svg>" } }]);
    view.element.querySelector(".wb-dial")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    view.element.querySelector(".bp-card svg")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    view.element.dispatchEvent(new Event("pointerleave"));
    expect(pointed.splice(0)).toEqual(["where", "b", null]);
  });

  /**
   * What the review of How is this worked out? found: pointing at the button
   * lit the number it stands under, as pointing at the number does, and
   * named it on the line beside the trend the button had chosen, two
   * statements side by side that seemed to disagree.
   */
  it("asks the bench to light, while How is this worked out? is pointed at, what pressing it would choose, and not the picture it stands under", () => {
    const view = board();
    view.show([], [{ node: "r", title: "Each decade", painting: NUMBER(20) }]);
    view.element.querySelector(".bp-card figcaption")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    view.element.querySelector(".wb-how")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    view.element.dispatchEvent(new Event("pointerleave"));
    expect(pointed.splice(0)).toEqual(["r", "how r is worked out", null]);
  });

  /**
   * What the study of the blueprints saw Anna and Marta do: press the number
   * on the board, expecting it to say where it comes from, and nothing
   * happened; the way to it was the button under it. The number is a way to
   * it too, and pointed at, lights what pressing it would choose, as the
   * button does; a chart keeps its own.
   */
  it("asks how a number is worked out where the number itself is pressed, as How is this worked out? does, lighting what that would choose while it is pointed at; a chart pressed asks nothing", () => {
    const view = board();
    view.show([], [{ node: "b", title: "Bars", painting: { html: "<svg><rect></rect></svg>" } }, { node: "r", title: "Each decade", painting: NUMBER(20) }, { node: "s", title: "Was", was: NUMBER(18), held: TREND }]);
    for (const pressed of [".bp-card[data-key='card:r'] .bp-readout .value", ".bp-card[data-key='card:s'] .bp-readout", ".bp-card[data-key='card:b'] rect"]) view.element.querySelector(pressed)?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect([traced.splice(0), found.splice(0)], "the number, the last one there was, and the chart pressed").toEqual([["r", "s"], []]);
    view.element.querySelector(".bp-readout .value")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(pointed.splice(0)).toEqual(["how r is worked out"]);
  });

  /**
   * What the review of the number pressed found: a reader choosing its
   * figures, to copy them, by a drag across them or a double-click, was
   * taken to the canvas, the page scrolled from under the hand. A drag that
   * leaves some of them chosen, and the second click of a double-click, ask
   * nothing; its first asks, as a link's would. Words chosen elsewhere on the
   * page keep no press on the number from asking.
   */
  it("asks nothing of a number whose figures are being chosen, by a drag across them or the second click of a double-click, and asks where it is pressed once, whatever is chosen elsewhere", () => {
    const view = board();
    const elsewhere = el("p", {}, "Words of the page");
    document.body.replaceChildren(view.element, elsewhere);
    view.show([], [{ node: "r", title: "Each decade", painting: NUMBER(20) }]);
    const value = view.element.querySelector(".bp-readout .value")!;
    /** What is chosen on the page: the whole of something, or, collapsed, the caret where a press left it. */
    const choose = (what: Node | null, collapsed = false) => {
      document.getSelection()!.removeAllRanges();
      if (!what) return;
      const range = document.createRange();
      range.selectNodeContents(what);
      if (collapsed) range.collapse(true);
      document.getSelection()!.addRange(range);
    };
    const press = (detail: number) => value.dispatchEvent(new MouseEvent("click", { bubbles: true, detail }));
    choose(value.firstChild);
    press(1);
    expect(traced.splice(0), "its figures chosen by a drag").toEqual([]);
    choose(value.firstChild, true);
    press(2);
    expect(traced.splice(0), "a second click").toEqual([]);
    press(1);
    expect(traced.splice(0), "pressed once, the caret left in it, as a browser leaves it").toEqual(["r"]);
    choose(elsewhere);
    press(1);
    expect(traced.splice(0), "pressed once, words chosen elsewhere").toEqual(["r"]);
    choose(null);
    document.body.replaceChildren();
  });

  /** What the review of the number pressed found too: the underline that tells a hand pointing at it that it can be pressed stayed on after a finger's tap, which leaves the pointer over it. */
  it("underlines a number on the board only under a pointer that hovers", () => {
    const sheet = readFileSync(join(__dirname, "workbench.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const hovering = [...sheet.matchAll(/@media \(hover: hover\) \{([\s\S]*?)\n\}/g)].map(([, inside = ""]) => inside).join("\n");
    const underlined = (text: string) => [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selector = "", body = ""]) => selector.includes(".bp-readout:hover") && /text-decoration/.test(body)).length;
    expect([underlined(sheet), underlined(hovering)]).toEqual([1, 1]);
  });

  /** A card's parts are matched by where they stand as it is drawn again: the button would be made anew, and the keyboard lost with the one it was on, where the picture before it goes. */
  it("keeps How is this worked out? the button it was, with the keyboard on it, when the picture above it goes or comes back", () => {
    const view = board();
    document.body.replaceChildren(view.element);
    view.show([], [{ node: "r", title: "Each decade", painting: NUMBER(20) }]);
    const how = view.element.querySelector<HTMLButtonElement>(".wb-how")!;
    how.focus();
    view.show([], [{ node: "r", title: "Each decade", problem: "choose where it reads its value from" }]);
    expect([view.element.querySelector(".bp-readout"), view.element.querySelector(".wb-how"), document.activeElement], "the picture gone").toEqual([null, how, how]);
    view.show([], [{ node: "r", title: "Each decade", painting: NUMBER(24) }]);
    expect([view.element.querySelector(".wb-how"), document.activeElement], "back").toEqual([how, how]);
    document.body.replaceChildren();
  });

  it("draws a picture again in place, so what grows is seen growing", () => {
    const view = board();
    view.show([], [{ node: "b", title: "Bars", painting: { html: '<svg><rect data-key="bar:1" height="3"></rect></svg>' } }]);
    const bar = view.element.querySelector("rect");
    view.show([], [{ node: "b", title: "Bars", painting: { html: '<svg><rect data-key="bar:1" height="9"></rect></svg>' } }]);
    expect(view.element.querySelector("rect")).toBe(bar);
    expect(bar?.getAttribute("height")).toBe("9");
  });

  it("brings one picture into view, whatever holds it moved no more than it has to, and nothing for a picture it does not show", () => {
    const view = board();
    view.show([], [{ node: "a", title: "Lines", painting: { html: "<svg></svg>" } }, { node: "b", title: "Bars", painting: { html: "<svg></svg>" } }]);
    const brought: [string | null | undefined, ScrollIntoViewOptions | boolean | undefined][] = [];
    for (const card of view.element.querySelectorAll<HTMLElement>(".bp-card")) card.scrollIntoView = (how) => void brought.push([card.querySelector("figcaption")?.textContent, how]);
    view.reveal("b");
    view.reveal("nowhere");
    expect(brought).toEqual([["Bars", { block: "nearest" }]]);
  });

  /**
   * A filter that kept no hour above 24 left the hour the evening is at its
   * highest a frame with nothing in it, and the board said nothing of why.
   * The review of what it says found Your numbers, written with no rows,
   * told to change what it asks for, which is nothing, and a join that
   * matched nothing told it kept none of the rows of one of its sides.
   */
  it("says over a picture drawn with no rows which step left it none, and how many rows it was handed, on each side, with a way to that step: and, where the rows are written into it, to write some", () => {
    const view = board();
    view.show(
      [],
      [
        { node: "p", title: "The hour the evening is at its highest", painting: { html: "<svg></svg>" }, emptied: { node: "late", title: "From hour 16 on", handed: [288], written: false } },
        { node: "o", title: "One", painting: { html: "<svg></svg>" }, emptied: { node: "k", title: "Keep rows", handed: [1], written: false } },
        { node: "m", title: "Mine", painting: { html: "<svg></svg>" }, emptied: { node: "d", title: "Your numbers", handed: [], written: true } },
        { node: "s", title: "Hers", painting: { html: "<svg></svg>" }, emptied: { node: "n", title: "Station", handed: [], written: false } },
        { node: "j", title: "Both", painting: { html: "<svg></svg>" }, emptied: { node: "t", title: "Join", handed: [12, 1], written: false } },
      ],
    );
    expect([...view.element.querySelectorAll(".bp-card .bp-problem")].map((why) => why.textContent)).toEqual([
      "Nothing to draw: From hour 16 on keeps none of the 288 rows it is handed — change what it asks for Find From hour 16 on",
      "Nothing to draw: Keep rows does not keep the one row it is handed — change what it asks for Find Keep rows",
      "Nothing to draw: Your numbers has no rows yet — write or paste some into it Find Your numbers",
      "Nothing to draw: Station gives no rows — change what it asks for Find Station",
      "Nothing to draw: Join matches none of the rows it is handed, 12 on one side and 1 on the other — change what it asks for Find Join",
    ]);
    view.element.querySelector<HTMLButtonElement>(".bp-problem button")!.click();
    expect([found.splice(0), traced.splice(0)]).toEqual([["late"], []]);
    expect(view.element.querySelectorAll(".bp-card svg").length, "the frame still drawn under it").toBe(5);
  });

  it("says why a picture is not there, and how to get one when there are none", () => {
    const view = board();
    view.show([], []);
    expect((view.element.querySelector(".wb-empty") as HTMLElement).hidden).toBe(false);
    view.show([], [{ node: "b", title: "Bars", problem: "height: the table has no column rain" }]);
    expect(view.element.querySelector(".bp-problem")?.textContent).toBe("height: the table has no column rain");
    expect((view.element.querySelector(".wb-empty") as HTMLElement).hidden).toBe(true);
  });

  it("says what it is, how to get a picture, and how one is worked out, in the words it is told, and the pictures it is told of", () => {
    const told = { ...workbenchSaid, board: { ...workbenchSaid.board, label: "The answers", empty: (pictures: readonly string[]) => `Paint ${pictures.join(" or ")}.`, how: "Where does it come from?", howOf: (title: string) => `Where does ${title} come from?` } };
    const view = new BoardView({ turn: () => {}, find: () => {}, trace: () => {}, point: () => {}, pointHow: () => {}, rename: () => {}, undo: () => {}, redo: () => {} }, told, ["Bar chart", "Line chart"]);
    view.show([], []);
    expect(view.element.getAttribute("aria-label")).toBe("The answers");
    expect(view.element.querySelector(".wb-empty")?.textContent).toBe("Paint Bar chart or Line chart.");
    view.show([], [{ node: "b", title: "Bars", painting: { html: "<svg></svg>" } }]);
    const how = view.element.querySelector(".wb-how");
    expect([how?.textContent, how?.getAttribute("aria-label")]).toEqual(["Where does it come from?", "Where does Bars come from?"]);
  });
});

/**
 * Pere's second task, from the study of the blueprints: el Raval chosen on
 * the board, the number it gave stood further down it, out of sight, and he
 * scrolled to find whether it had changed; on a phone, nothing near the
 * dials said what Undo had done. What the last edit did stands right under
 * the dials now, with the button that takes it back.
 */
describe("what the last edit did, under the dials", () => {
  const RAVAL: RunReport = { edit: "Station set to el Raval", done: "Station set to el Raval.", answers: "Each decade: +16.53 days a decade, was +5.65.", back: "undo", changed: new Set(), was: new Map() };
  const report = (view: BoardView) => view.element.querySelector<HTMLElement>(".wb-report");
  const back = (view: BoardView) => view.element.querySelector<HTMLButtonElement>(".wb-report button");

  it("stands between the dials and the pictures, saying what was done and what it changed, with a button that takes it back", () => {
    const view = board();
    view.show([station], [{ node: "r", title: "Each decade", painting: NUMBER(16.53) }], null, RAVAL);
    expect([...view.element.children].map((part) => part.classList[0])).toEqual(["wb-dials", "wb-report", "wb-cards", "wb-empty"]);
    expect(report(view)?.querySelector("p")?.textContent).toBe("Station set to el Raval. Each decade: +16.53 days a decade, was +5.65.");
    expect([back(view)?.textContent, back(view)?.title, back(view)?.hidden]).toEqual(["↶ Undo", "Undo: Station set to el Raval (Ctrl+Z)", false]);
    back(view)?.click();
    expect(stepped.splice(0)).toEqual(["undo"]);
  });

  /** Heard as it changes, and only what changed: what was done is the reader's own doing, or said by the line Undo and Redo speak on, and would be heard twice. */
  it("is heard as what it changed changes, from a place that is there before the first edit, so the first is heard too", () => {
    const view = board();
    view.show([station], [], null, null);
    const live = view.element.querySelector(".wb-report [aria-live='polite']");
    expect(live?.textContent).toBe("");
    view.show([station], [], null, RAVAL);
    expect(view.element.querySelector(".wb-report [aria-live='polite']")).toBe(live);
    expect(live?.textContent).toBe("Each decade: +16.53 days a decade, was +5.65.");
  });

  it("does again what Undo took back, from the same button, with the keyboard left on it", () => {
    const view = board();
    document.body.append(view.element);
    view.show([station], [], null, RAVAL);
    const button = back(view);
    button?.focus();
    view.show([station], [], null, { ...RAVAL, done: "Undone: Station set to el Raval.", answers: "Each decade: +5.65 days a decade, was +16.53.", back: "redo" });
    expect(back(view)).toBe(button);
    expect([button?.textContent, button?.title, document.activeElement === button]).toEqual(["↷ Redo", "Redo: Station set to el Raval (Ctrl+Shift+Z)", true]);
    button?.click();
    expect(stepped.splice(0)).toEqual(["redo"]);
    view.element.remove();
  });

  /** What was done and what it changed, seen where it changed it too: the number that changed with what it was under it, as the line under the dials says it. */
  it("marks each picture the last edit changed, and says under a figure it changed what it was; and none once there is no edit to say", () => {
    const view = board();
    const cards = [
      { node: "r", title: "Each decade", painting: NUMBER(16.53) },
      { node: "b", title: "Days a year", painting: { html: "<svg></svg>" } },
      { node: "o", title: "Other", painting: { html: "<svg></svg>" } },
    ];
    view.show([station], cards, null, { ...RAVAL, changed: new Set(["where", "r", "b"]), was: new Map([["r", "+5.65"]]) });
    const card = (node: string) => view.element.querySelector(`.bp-card[data-key="card:${node}"]`);
    const number = card("r")?.querySelector(".bp-readout");
    expect(["r", "b", "o"].map((node) => card(node)?.className)).toEqual(["bp-card changed", "bp-card changed", "bp-card"]);
    expect([...(card("r")?.children ?? [])].map((part) => part.className)).toEqual(["", "bp-problem", "bp-painting", "bp-was", "bp-caption", "wb-how"]);
    expect(card("r")?.querySelector(".bp-was")?.textContent).toBe("was +5.65");
    expect(card("b")?.querySelector(".bp-was"), "a picture says no was").toBeNull();
    view.show([station], cards, null);
    expect(["r", "b", "o"].map((node) => card(node)?.className)).toEqual(["bp-card", "bp-card", "bp-card"]);
    expect(card("r")?.querySelector(".bp-was")).toBeNull();
    expect(card("r")?.querySelector(".bp-readout"), "the number, where it stood").toBe(number);
  });

  it("offers no Undo before it is drawn from a run, while it shows the board the build wrote", () => {
    const view = board();
    view.showStill('<figure class="bp-card"></figure>');
    expect([back(view)?.hidden, report(view)?.classList.contains("told")]).toEqual([true, false]);
  });

  /** Words written again into a place that is heard are heard again: a run that changed nothing more, drawn again, would say it all over. */
  it("says what was done alone where it changed nothing seen, and writes again where it is heard only what changed", async () => {
    const view = board();
    view.show([station], [], null, { ...RAVAL, edit: "Days a year moved", done: "Days a year moved.", answers: "" });
    expect([report(view)?.querySelector("p")?.textContent, report(view)?.classList.contains("told")]).toEqual(["Days a year moved.", true]);
    view.show([station], [], null, RAVAL);
    const written: MutationRecord[] = [];
    const watching = new MutationObserver((records) => written.push(...records));
    watching.observe(view.element.querySelector(".wb-report [aria-live='polite']")!, { childList: true, characterData: true, subtree: true });
    view.show([station], [], null, { ...RAVAL });
    await Promise.resolve();
    watching.disconnect();
    expect(written, "drawn again, nothing to hear").toEqual([]);
  });

  /**
   * On the whole window the board is a glimpse under the canvas, and this
   * line stood below the window, out of sight of the dial just turned, on a
   * phone at either bench. Brought into view once the hand lets go, it moves
   * nothing from under a hand that still drags a slider; an edit made on the
   * canvas, where the reader looks, moves the canvas nowhere.
   */
  it("brings itself into view on the whole window once a hand lets go of a dial it turned, or of its button, and again as what that changed comes to be said; never in the page, while the hand still drags, or for an edit made elsewhere", () => {
    const year: Dial = { node: "from", label: "From", value: 2000, editor: { kind: "number", min: 1780, max: 2026, step: 1 }, said: "2000", targets: [] };
    const said = (done: string, answers = "", back: RunReport["back"] = "undo"): RunReport => ({ ...RAVAL, edit: done, done, answers, back });
    let holds: Literal = 2000;
    /** The dial as the blueprint holds it. */
    const dials = () => [{ ...year, value: holds }];
    // As a bench draws a value written, at once, saying what was done before it has run; and a value the dial holds already, which writes nothing.
    const view: BoardView = board({
      turn: (_node, value) => {
        if (value !== holds) view.show(dials(), [], null, said(`From set to ${String((holds = value))}.`));
      },
      undo: () => view.show(dials(), [], null, said("Undone: From set to 2002.", "", "redo")),
    });
    view.show(dials(), [], null, null);
    const brought: string[] = [];
    const line = report(view)!;
    line.scrollIntoView = (how) => void brought.push(`${line.querySelector("p")?.textContent} ${JSON.stringify(how)}`);
    const slider = view.element.querySelector<HTMLInputElement>("input[type=range]")!;
    const drag = (value: number) => {
      slider.value = String(value);
      slider.dispatchEvent(new Event("input"));
    };
    const letGo = () => slider.dispatchEvent(new Event("change"));
    drag(2001);
    letGo();
    view.show(dials(), [], null, said("From set to 2001.", "Each decade: +0.2."));
    expect(brought.splice(0), "in the page").toEqual([]);
    view.onTheWholeWindow(true);
    drag(2002);
    view.show(dials(), [], null, said("From set to 2002.", "Each decade: +0.3."));
    expect(brought.splice(0), "dragged, the hand still on it").toEqual([]);
    letGo();
    expect(brought.splice(0), "let go of").toEqual(['From set to 2002. Each decade: +0.3. {"block":"nearest"}']);
    view.show(dials(), [], null, said("From set to 2002.", "Each decade: +0.3."));
    expect(brought.splice(0), "drawn again, nothing new said").toEqual([]);
    view.show(dials(), [], null, said("From set to 2002.", "Each decade: +0.3. Fetching its data…"));
    expect(brought.splice(0), "what it did, as it comes to be said").toEqual(['From set to 2002. Each decade: +0.3. Fetching its data… {"block":"nearest"}']);
    back(view)?.click();
    view.show(dials(), [], null, said("Undone: From set to 2002.", "Each decade: +0.2, was +0.3.", "redo"));
    expect(brought.splice(0), "its button pressed, and what that changed").toEqual(['Undone: From set to 2002. {"block":"nearest"}', 'Undone: From set to 2002. Each decade: +0.2, was +0.3. {"block":"nearest"}']);
    view.show(dials(), [], null, said("Trend set to every year."));
    view.show(dials(), [], null, said("Trend set to every year.", "Each decade: +0.4, was +0.2."));
    expect(brought.splice(0), "an edit made elsewhere").toEqual([]);
    view.onTheWholeWindow(false);
    drag(2003);
    letGo();
    view.show(dials(), [], null, said("From set to 2003.", "Each decade: +0.5."));
    expect(brought.splice(0), "the whole window given back").toEqual([]);
  });

  it("says nothing and offers nothing before the first edit, or once another blueprint is opened", () => {
    const view = board();
    view.show([station], [], null, RAVAL);
    view.show([station], [], null);
    expect([report(view)?.querySelector("p")?.textContent, back(view)?.hidden, report(view)?.classList.contains("told")]).toEqual(["", true, false]);
  });
});

/**
 * A picture the blueprint was being worked out again for blanked out, and
 * came back once it could be painted: a station turned, and its bars were
 * gone while the next station's file came; a trend given a single year, and
 * the number of Each decade was gone, under words that said it was fetching
 * its data, which nothing was, for as long as the reader looked — what Anna
 * met in the study of the blueprints.
 */
describe("a picture the blueprint cannot paint anew", () => {
  it("keeps the last one there was where it stood, greyed, under which step before it cannot run, and why, with a way to that step; and is drawn again in colour where it stands once it can be", () => {
    const view = board();
    view.show([], [{ node: "r", title: "Each decade", painting: NUMBER(20) }]);
    const number = view.element.querySelector(".bp-readout");
    view.show([], [{ node: "r", title: "Each decade", was: NUMBER(20), held: TREND }]);
    const card = view.element.querySelector(".bp-card") as HTMLElement;
    expect(card.className).toBe("bp-card unpainted stale");
    expect(view.element.querySelector(".bp-readout"), "the same number, kept where it stood").toBe(number);
    expect(card.querySelector(".bp-caption")?.textContent).toBe("along the straight line");
    expect(card.querySelector(".bp-problem")?.textContent).toBe("Held back: Trend cannot run — a trend needs nights for at least two different years, and has only 2004 Find Trend");
    const find = card.querySelector(".bp-problem button") as HTMLButtonElement;
    expect(find.textContent).toBe("Find Trend");
    find.click();
    expect(found.splice(0)).toEqual(["fit"]);
    pointed.length = 0;
    find.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(pointed.splice(0), "the step it takes a reader to, lit, and told apart from where a picture comes from: the picture it holds back").toEqual(["fit, which holds r back"]);
    view.show([], [{ node: "r", title: "Each decade", painting: NUMBER(24) }]);
    expect([card.className, card.querySelector(".bp-problem")?.textContent, view.element.querySelector(".bp-readout")]).toEqual(["bp-card", "", number]);
    expect(number?.textContent).toBe("24");
  });

  it("says it is fetching its data only while a file is on its way, over the last picture there was; and nothing at all before the blueprint has run", () => {
    const view = board();
    view.show([], [{ node: "b", title: "Bars", was: NUMBER(7), waiting: true }]);
    const card = view.element.querySelector(".bp-card") as HTMLElement;
    expect([card.className, card.querySelector(".bp-problem")?.textContent, card.querySelector(".bp-readout")?.textContent]).toEqual(["bp-card waiting stale", "Fetching its data…", "7"]);
    view.show([], [{ node: "b", title: "Bars", waiting: true }]);
    expect([card.className, card.querySelector(".bp-problem")?.textContent, card.querySelector(".bp-painting")]).toEqual(["bp-card waiting", "Fetching its data…", null]);
    view.show([], [{ node: "b", title: "Bars" }]);
    expect([card.className, card.querySelector(".bp-problem")?.textContent]).toEqual(["bp-card unpainted", ""]);
  });

  it("keeps it beside whatever else stops it: its own node failing, or a wire taken from it", () => {
    const view = board();
    view.show([], [{ node: "b", title: "Bars", was: NUMBER(7), problem: "height: the table has no column rain" }]);
    expect([view.element.querySelector(".bp-card")?.className, view.element.querySelector(".bp-problem")?.textContent, view.element.querySelector(".bp-readout")?.textContent]).toEqual(["bp-card unpainted stale", "height: the table has no column rain", "7"]);
    view.show([], [{ node: "b", title: "Bars", was: NUMBER(7), problem: "choose where it reads its table from" }]);
    expect([view.element.querySelector(".bp-problem")?.textContent, view.element.querySelector(".bp-readout")?.textContent]).toEqual(["choose where it reads its table from", "7"]);
  });

  it("says of a picture held back what the page said of it before any script, so that nothing changes but the way to the step when the board is drawn here", () => {
    const { blueprint } = parseBlueprint('n = nights\nsome = keep table: n column: year is: at-least value: 2004\nfit = trend "The slope" table: some y: nights\nreadout "Each decade" value: fit.per-ten', aKit);
    const evaluation = evaluateBlueprint(blueprint, aKit, { read: () => "" });
    const still = document.createElement("div");
    still.innerHTML = renderBoard(blueprint, aKit, evaluation, () => "");
    const view = board();
    view.show([], cardsOf(blueprint, aKit, evaluation));
    const said = still.querySelector(".bp-problem")?.textContent;
    expect(said).toBe("Held back: The slope cannot run — a trend needs nights for at least two different years, and has only 2004");
    expect(view.element.querySelector(".bp-problem")?.textContent).toBe(`${said} Find The slope`);
  });

  it("says under a picture the few rows a step before it left out, as the page said it before any script", () => {
    const { blueprint } = parseBlueprint('n = nights\nsome = keep "Not the last" table: n column: year is: below value: 2004\nfit = trend table: some y: nights\nreadout "Each decade" value: fit.per-ten', aKit);
    const evaluation = evaluateBlueprint(blueprint, aKit, { read: () => "" });
    const still = document.createElement("div");
    still.innerHTML = renderBoard(blueprint, aKit, evaluation, () => "");
    const view = board();
    view.show([], cardsOf(blueprint, aKit, evaluation));
    expect([still.querySelector(".bp-left-out")?.textContent, view.element.querySelector(".bp-left-out")?.textContent]).toEqual(["2004 left out by Not the last", "2004 left out by Not the last"]);
    view.show([], [{ node: "readout", title: "Each decade", painting: NUMBER(7) }]);
    expect(view.element.querySelector(".bp-left-out"), "and nothing, where none were").toBeNull();
  });

  it("says under a picture the words its caption holds, as the page said them before any script, before what the picture says of itself, and greys them with it", () => {
    const { blueprint } = parseBlueprint('n = nights\nbars "Nights a year" table: n caption: "Made up: two more each year."', aKit);
    const evaluation = evaluateBlueprint(blueprint, aKit, { read: () => "" });
    const still = document.createElement("div");
    still.innerHTML = renderBoard(blueprint, aKit, evaluation, () => "");
    const view = board();
    view.show([], cardsOf(blueprint, aKit, evaluation));
    const order = (where: Element) => [...(where.querySelector(".bp-card")?.children ?? [])].map((part) => part.className || part.tagName.toLowerCase()).filter((part) => part !== "wb-how");
    expect([still.querySelector(".bp-words")?.textContent, view.element.querySelector(".bp-words")?.textContent]).toEqual(["Made up: two more each year.", "Made up: two more each year."]);
    expect(order(view.element).filter((part) => part !== "bp-problem"), "in the order the page has them").toEqual(order(still));
    expect(order(still)).toEqual(["figcaption", "bp-painting", "bp-words", "bp-caption", "bp-credits"]);
    const card = cardsOf(blueprint, aKit, evaluation)[0];
    view.show([], [{ node: "bars", title: "Nights a year", ...(card?.painting && { was: card.painting }), waiting: true }]);
    expect(view.element.querySelector(".bp-card.stale .bp-words")?.textContent, "the last one there was, kept with its words").toBe("Made up: two more each year.");
  });

  it("says under a number, and under a table, the words a reader wrote in their caption, where it says them under any picture: straight under it", () => {
    const read = () => "";
    const years = { columns: [{ name: "year", kind: "number" as const, key: true }], rows: [{ year: 2005 }, { year: 2006 }, { year: 2007 }] };
    const number = readoutNode.run({ value: 5.65, unit: "days", caption: "More each decade." }, { read }).painting;
    const table = showTableNode.run({ table: years, rows: 2, caption: "The first two years." }, { read }).painting;
    const view = board();
    view.show([], [
      { node: "change", title: "Change", ...(number && { painting: number }) },
      { node: "years", title: "Years", ...(table && { painting: table }) },
    ]);
    expect([...view.element.querySelectorAll(".bp-card")].map((card) => card.querySelector(".bp-painting + .bp-words")?.textContent)).toEqual(["More each decade.", "The first two years."]);
  });

  /** The page's board said of a picture with nothing wired into it that it needed value, the board in the browser to wire a value into it, and its node's foot to choose where it reads its value from. */
  it("says of a picture its node cannot paint what the page said of it before any script, and its node's foot", () => {
    const { blueprint } = parseBlueprint('readout "Each decade"', aKit);
    const evaluation = evaluateBlueprint(blueprint, aKit, { read: () => "" });
    const still = document.createElement("div");
    still.innerHTML = renderBoard(blueprint, aKit, evaluation, () => "");
    const view = board();
    view.show([], cardsOf(blueprint, aKit, evaluation));
    expect([still.querySelector(".bp-problem")?.textContent, view.element.querySelector(".bp-problem")?.textContent]).toEqual(["choose where it reads its value from", "choose where it reads its value from"]);
  });

  it("says why in the words it is told: a step of a kind not known, the way to it, and a file on its way", () => {
    const told = { ...workbenchSaid, foot: { unknown: (kind: string) => `there is no kind of box called ${kind}` }, board: { ...workbenchSaid.board, fetching: "On its way…", heldBack: (title: string, why: string) => `${title} stops it: ${why}.`, find: (title: string) => `Go to ${title}` } };
    const view = new BoardView({ turn: () => {}, find: () => {}, trace: () => {}, point: () => {}, pointHow: () => {}, rename: () => {}, undo: () => {}, redo: () => {} }, told);
    view.show([], [{ node: "b", title: "Bars", held: { node: "u", title: "weather", kind: "weather", result: { state: "unknown" } } }]);
    expect(view.element.querySelector(".bp-problem")?.textContent).toBe("weather stops it: there is no kind of box called weather. Go to weather");
    view.show([], [{ node: "b", title: "Bars", waiting: true }]);
    expect(view.element.querySelector(".bp-problem")?.textContent).toBe("On its way…");
  });
});

/**
 * A bench that answers first unfolds, under the picture asked, the steps
 * that make it, where the reader is looking, rather than taking them to a
 * canvas: the board keeps a place for it there, which the bench fills, and
 * leaves it to the bench as it draws the pictures again around it.
 */
describe("a board whose way to how a picture is made unfolds under it", () => {
  const unfolding = (bench: Partial<BoardHands> = {}) =>
    new BoardView({ turn: () => {}, find: () => {}, trace: () => {}, point: () => {}, pointHow: () => {}, rename: () => {}, undo: () => {}, redo: () => {}, ...bench }, workbenchSaid, undefined, true);
  const cards = (value: number) => [
    { node: "b", title: "Bars", painting: { html: "<svg></svg>" } },
    { node: "r", title: "Each decade", painting: NUMBER(value) },
  ];

  it("keeps a place under the picture asked, after its button, which says it is open, and the button of every other that it is not; none, where it unfolds nothing", () => {
    const view = unfolding();
    view.show([], cards(20), "r");
    const shut = view.element.querySelector('.bp-card[data-key="card:b"] .wb-how');
    const open = view.element.querySelector('.bp-card[data-key="card:r"] .wb-how');
    expect([shut?.getAttribute("aria-expanded"), open?.getAttribute("aria-expanded")]).toEqual(["false", "true"]);
    expect(open?.nextElementSibling).toBe(view.unfoldedIn("r"));
    expect([view.unfoldedIn("r")?.className, view.unfoldedIn("b"), view.unfoldedIn("nowhere")]).toEqual(["wb-unfolded", null, null]);
    view.show([], cards(20));
    expect([view.unfoldedIn("r"), view.element.querySelector(".wb-how")?.getAttribute("aria-expanded")], "folded").toEqual([null, "false"]);
    const plain = board();
    plain.show([], cards(20), "r");
    expect([plain.unfoldedIn("r"), plain.element.querySelector(".wb-how[aria-expanded]")], "the canvas's board, whose How takes the reader to the canvas").toEqual([null, null]);
  });

  it("leaves what the bench put in that place as it is while the picture over it is drawn again, a field a hand types in keeping the keyboard", () => {
    const view = unfolding();
    document.body.replaceChildren(view.element);
    view.show([], cards(20), "r");
    const field = document.createElement("input");
    view.unfoldedIn("r")?.append(field);
    field.focus();
    view.show([], cards(24), "r");
    expect([view.element.querySelector(".bp-readout .value")?.textContent, view.unfoldedIn("r")?.firstChild, document.activeElement]).toEqual(["24", field, field]);
    document.body.replaceChildren();
  });

  it("points at nothing of the board while a hand is among what the bench put under a picture, and at the picture again once it is over the picture", () => {
    const pointed: (string | null)[] = [];
    const view = unfolding({ point: (node) => pointed.push(node) });
    view.show([], cards(20), "r");
    const step = el("li", { "data-node": "fit" }, el("span", {}, "Fit a straight line"));
    view.unfoldedIn("r")?.append(step);
    step.firstElementChild?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    view.element.querySelector('.bp-card[data-key="card:r"] figcaption')?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(pointed).toEqual([null, "r"]);
  });

  it("says which picture a way to the step that holds it back is under, as well as the step", () => {
    const asked: [string, string | undefined][] = [];
    const view = unfolding({ find: (node, picture) => asked.push([node, picture]) });
    view.show([], [{ node: "r", title: "Each decade", was: NUMBER(20), held: TREND }]);
    view.element.querySelector<HTMLButtonElement>(".wb-held")?.click();
    expect(asked).toEqual([["fit", "r"]]);
  });
});

/**
 * In Your own, the reader's table is what they change, as a dial is what a
 * reader of another blueprint turns: a bench stands it on the board where a
 * dial would, before the dials, as the data comes before what is turned on
 * it, so that what the last edit did still stands right under the dial
 * turned.
 */
describe("what a bench stands on the board where a dial would", () => {
  it("stands before the dials, what the last edit did right under them, kept as the board is drawn again, and goes when the bench takes it away, leaving the board as every bench draws it", () => {
    const view = board();
    const table = el("div", { class: "mine" }, "your table");
    view.stand([table]);
    view.show([station], [{ node: "b", title: "Bars", painting: { html: "<svg></svg>" } }]);
    const parts = [...view.element.children].map((part) => part.className);
    expect(parts.slice(0, 3)).toEqual(["wb-stood", "wb-dials", "wb-report"]);
    expect(view.element.querySelector(".wb-stood")?.firstChild).toBe(table);
    view.show([], []);
    expect([view.element.querySelector(".wb-stood")?.firstChild, view.element.querySelector(".wb-empty")?.hasAttribute("hidden")], "a board with something to change is no empty board").toEqual([table, true]);
    view.stand([]);
    expect([view.element.querySelector(".wb-stood"), [...view.element.children].map((part) => part.className)]).toEqual([null, ["wb-dials", "wb-report", "wb-cards", "wb-empty"]]);
    expect(view.element.querySelector(".wb-empty")?.hasAttribute("hidden"), "nothing on it any more").toBe(false);
  });

  it("leaves a table the keyboard is in where it stands as it is handed again", () => {
    const view = board();
    document.body.replaceChildren(view.element);
    const field = el("textarea", {});
    const table = el("div", {}, field);
    view.stand([table]);
    field.focus();
    view.stand([table]);
    expect([table.parentElement?.className, document.activeElement]).toEqual(["wb-stood", field]);
    document.body.replaceChildren();
  });
});
