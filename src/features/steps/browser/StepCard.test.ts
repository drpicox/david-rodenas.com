// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Literal } from "../../../platform/blueprint/NodeKind";
import type { SentencePart } from "../../../platform/blueprint/sentences/sentenceOf";
import type { InputShown } from "../../../platform/workbench/browser/InputRow";
import { StepCard, type StepShown } from "./StepCard";

/** A list of a table's columns to choose from, as a step's blank is written with, telling what it is set to. */
const listOf = (label: string, value: string, told: [string, Literal | undefined][] = []): InputShown => ({
  editor: { kind: "choice", choices: ["whole", "year", "days"].map((column) => ({ value: column, label: column })) },
  value,
  options: { style: "inline", label, changed: (written) => told.push([label, written]) },
});
const FILTER = (value: string): SentencePart[] => [
  { words: "Keep the rows where " },
  { blank: "column", holds: "whole" },
  { words: " " },
  { blank: "is", holds: "equals" },
  { run: [{ words: " " }, { blank: "value", holds: value }], said: value !== "" },
];
const shown = (parts: readonly SentencePart[], controls: ReadonlyMap<string, InputShown>, more: Partial<StepShown> = {}): StepShown => ({ number: 2, parts, controls, gave: "", trouble: false, ...more });
/** Words as a reader reads them, a part in brackets among them: and in each box what it shows. */
const readOf = (node: Node): string => (node.nodeType === 3 ? (node.textContent ?? "") : (node as Element).matches(".st-blank") ? `[${(node as Element).querySelector("select")?.value}]` : [...node.childNodes].map(readOf).join(""));
/** The step as a reader reads it: its words, and in each box what it shows. */
const read = (card: StepCard) => [...(card.element.querySelector(".st-sentence")?.childNodes ?? [])].map(readOf).join("");

afterEach(() => document.body.replaceChildren());

describe("a step of a blueprint, read as a sentence", () => {
  it("is numbered, and says its sentence with a box for each blank a hand writes and the rest as it reads; a part in brackets left unsaid, whose blank no hand writes there, says nothing", () => {
    const card = new StepCard("whole");
    card.show(shown(FILTER(""), new Map([["column", listOf("column", "whole")]])));
    expect(card.element.querySelector(".st-number")?.textContent).toBe("2");
    expect(card.element.dataset["node"]).toBe("whole");
    expect(read(card)).toBe("Keep the rows where [whole] equals");
  });

  it("writes a blank it says twice where it says it first, and reads it as what it holds after: one value, one place to change it", () => {
    const card = new StepCard("bars");
    const parts: SentencePart[] = [{ words: "Draw a bar for each " }, { blank: "x", holds: "year" }, { words: ", where they stand one " }, { blank: "x", holds: "year" }, { words: " after another" }];
    card.show(shown(parts, new Map([["x", listOf("x", "year")]])));
    expect(read(card)).toBe("Draw a bar for each [year], where they stand one year after another");
    expect(card.element.querySelectorAll("select")).toHaveLength(1);
  });

  it("tells what a hand chooses in a box", () => {
    const told: [string, Literal | undefined][] = [];
    const card = new StepCard("whole");
    card.show(shown(FILTER(""), new Map([["column", listOf("column", "whole", told)]])));
    const list = card.element.querySelector("select");
    if (list) list.value = "year";
    list?.dispatchEvent(new Event("change", { bubbles: true }));
    expect(told).toEqual([["column", "year"]]);
  });

  it("keeps the box a hand is on when it is drawn again reading the same, and, written anew, the keyboard on the same blank, without moving the page to it: the hand is already there", () => {
    const card = new StepCard("whole");
    document.body.append(card.element);
    const controls = new Map([
      ["column", listOf("column", "whole")],
      ["value", listOf("value", "days")],
    ]);
    card.show(shown(FILTER("days"), controls));
    const column = card.element.querySelector<HTMLSelectElement>('[data-blank="column"] select');
    column?.focus();
    card.show(shown(FILTER("days"), controls));
    expect(card.element.querySelector('[data-blank="column"] select'), "the same box").toBe(column);
    const focused = vi.spyOn(HTMLElement.prototype, "focus");
    // A test that asks for no value: the part that would say it is no longer the step's.
    card.show(shown([...FILTER("").slice(0, 3), { blank: "is", holds: "has a value" }], controls));
    expect(read(card)).toBe("Keep the rows where [whole] has a value");
    expect(document.activeElement?.closest("[data-blank]")?.getAttribute("data-blank")).toBe("column");
    expect(focused.mock.calls.at(-1)).toEqual([{ preventScroll: true }]);
    focused.mockRestore();
  });

  it("offers a part in brackets left unsaid, its words standing back, where a hand writes every blank in it: a blank rubbed out is written again where it was, the box the keyboard is in kept, and said once more, the part stands out again", () => {
    const card = new StepCard("whole");
    document.body.append(card.element);
    const controls = new Map([
      ["column", listOf("column", "whole")],
      ["value", listOf("value", "")],
    ]);
    card.show(shown(FILTER(""), controls));
    const value = card.element.querySelector<HTMLSelectElement>('[data-blank="value"] select');
    const run = value?.closest(".st-run");
    expect(read(card), "a box for the value no step has yet").toBe("Keep the rows where [whole] equals []");
    expect(run?.classList.contains("st-unsaid"), "standing back").toBe(true);
    value?.focus();
    card.show(shown(FILTER("days"), new Map([...controls, ["value", listOf("value", "days")]])));
    expect([card.element.querySelector('[data-blank="value"] select'), document.activeElement], "the same box, the keyboard in it").toEqual([value, value]);
    expect(run?.classList.contains("st-unsaid"), "said").toBe(false);
    card.show(shown(FILTER(""), controls));
    expect([card.element.querySelector('[data-blank="value"] select'), document.activeElement, run?.classList.contains("st-unsaid")], "rubbed out, still there to write again").toEqual([value, value, true]);
  });

  it("leaves out a part in brackets left unsaid where it names something no hand writes there: the fitted line a trend hands on, which a wire brings", () => {
    const card = new StepCard("bars");
    const parts = (line: string): SentencePart[] => [{ words: "Draw a bar for each " }, { blank: "x", holds: "year" }, { run: [{ words: ", with the fitted line from " }, { blank: "line", holds: line }], said: line !== "" }];
    const controls = new Map([["x", listOf("x", "year")]]);
    card.show(shown(parts(""), controls));
    expect(read(card)).toBe("Draw a bar for each [year]");
    card.show(shown(parts("Trend"), controls));
    expect(read(card)).toBe("Draw a bar for each [year], with the fitted line from Trend");
  });

  it("writes a yes or no as a box to tick with its words beside it, one thing to press, the words too; unticked, it stands back, still there to tick", () => {
    const told: [string, Literal | undefined][] = [];
    const card = new StepCard("dots");
    document.body.append(card.element);
    const parts = (fit: boolean): SentencePart[] => [{ words: "Draw a dot for each row" }, { run: [{ words: ", with the " }, { blank: "fit", holds: fit ? "fitted line" : "" }], said: fit }];
    const flag = (fit: boolean): InputShown => ({ editor: { kind: "flag" }, value: fit, options: { style: "inline", label: "fitted line", changed: (written) => told.push(["fit", written]) } });
    card.show(shown(parts(true), new Map([["fit", flag(true)]])));
    const blank = card.element.querySelector<HTMLElement>('[data-blank="fit"]');
    expect([blank?.tagName, blank?.textContent, blank?.querySelector<HTMLInputElement>("input[type=checkbox]")?.checked]).toEqual(["LABEL", "fitted line", true]);
    expect(card.element.querySelector(".st-sentence")?.textContent).toBe("Draw a dot for each row, with the fitted line");
    blank?.querySelector<HTMLElement>(".st-flag-words")?.click();
    expect(told, "the words pressed untick it").toEqual([["fit", false]]);
    card.show(shown(parts(false), new Map([["fit", flag(false)]])));
    expect([card.element.querySelector('[data-blank="fit"]'), blank?.closest(".st-run")?.classList.contains("st-unsaid")]).toEqual([blank, true]);
  });

  it("says under it what it gave, marked where it is trouble to mend, and draws a picture of what it worked out where it has one: before it has run, the room for both kept, and while it waits, its last picture, faint", () => {
    const card = new StepCard("trend");
    const gave = card.element.querySelector<HTMLElement>(".st-gave");
    const picture = card.element.querySelector<HTMLElement>(".st-picture");
    card.show(shown(FILTER(""), new Map(), { gave: "+5.65 days a decade, shown as Each decade.", picture: "<svg></svg>" }));
    expect([gave?.textContent, gave?.hidden, gave?.classList.contains("trouble"), picture?.hidden, picture?.innerHTML]).toEqual(["+5.65 days a decade, shown as Each decade.", false, false, false, "<svg></svg>"]);
    card.show(shown(FILTER(""), new Map(), { gave: "Choose where it reads its table from.", trouble: true }));
    expect([gave?.classList.contains("trouble"), picture?.hidden]).toEqual([true, true]);
    card.show(shown(FILTER(""), new Map(), { picture: "" }));
    expect([gave?.hidden, gave?.textContent, picture?.hidden, picture?.innerHTML], "nothing said or drawn before it has run, the room for both kept").toEqual([false, "", false, ""]);
    card.show(shown(FILTER(""), new Map(), { gave: "Waits for Nights.", picture: "<svg></svg>", stale: true }));
    expect([picture?.innerHTML, picture?.classList.contains("st-stale")], "its last picture, kept while it waits").toEqual(["<svg></svg>", true]);
    card.show(shown(FILTER(""), new Map(), { gave: "+5.65 days a decade.", picture: "<svg></svg>" }));
    expect(picture?.classList.contains("st-stale")).toBe(false);
  });

  it("says, while a reader is taken to it, why they were: over its sentence, where they are, whatever is said elsewhere", () => {
    const card = new StepCard("trend");
    const told = card.element.querySelector<HTMLElement>(".st-told");
    card.show(shown(FILTER(""), new Map(), { told: "Each decade is worked out in step 3, lit with the steps it stands on." }));
    expect([told?.hidden, told?.textContent, told?.nextElementSibling?.className]).toEqual([false, "Each decade is worked out in step 3, lit with the steps it stands on.", "st-sentence"]);
    card.show(shown(FILTER(""), new Map()));
    expect(told?.hidden).toBe(true);
  });

  it("says over its sentence the name it is called by, where it has one of its own: what the steps after it, the board and what a step applies to call it", () => {
    const card = new StepCard("years");
    const name = card.element.querySelector<HTMLElement>(".st-name");
    card.show(shown(FILTER(""), new Map(), { name: "A year a row" }));
    expect([name?.hidden, name?.textContent, name?.compareDocumentPosition(card.element.querySelector(".st-sentence") as Node)]).toEqual([false, "A year a row", Node.DOCUMENT_POSITION_FOLLOWING]);
    card.show(shown(FILTER(""), new Map()));
    expect(name?.hidden).toBe(true);
  });

  it("says, of a step a reader put in, what it applies to: each step that reads it, by name, with a ✕ that takes it off where it can be; the ✕ a hand is on kept as it is drawn again saying the same, doing what it was last told", () => {
    const card = new StepCard("keep");
    document.body.append(card.element);
    const did: string[] = [];
    const applies = (said: string): StepShown["applies"] => ({
      said: "Applies to",
      to: [{ name: "The season's mean night", off: { about: "Take The season's mean night off this step", act: () => did.push(`${said}: lines`) } }, { name: "Each decade" }],
    });
    card.show(shown(FILTER(""), new Map(), { applies: applies("first") }));
    const line = card.element.querySelector<HTMLElement>(".st-applies");
    expect([line?.hidden, [...(line?.querySelectorAll(".st-chip") ?? [])].map((chip) => chip.textContent)]).toEqual([false, ["The season's mean night✕", "Each decade"]]);
    const off = line?.querySelector<HTMLButtonElement>(".st-chip-off");
    expect(off?.title).toBe("Take The season's mean night off this step");
    off?.focus();
    card.show(shown(FILTER(""), new Map(), { applies: applies("second") }));
    expect(document.activeElement).toBe(off);
    off?.click();
    expect(did).toEqual(["second: lines"]);
    card.show(shown(FILTER(""), new Map(), { applies: { said: "Nothing after it uses what it gives.", to: [] } }));
    expect(line?.textContent).toBe("Nothing after it uses what it gives.");
    card.show(shown(FILTER(""), new Map()));
    expect(line?.hidden).toBe(true);
  });

  it("says, of a step that changes no answer, so, right under what it gave, and stands dashed, as the canvas draws one; and no longer once it changes one", () => {
    const card = new StepCard("mean");
    const quiet = "Changes no answer: what it gives goes to no picture on the board.";
    card.show(shown(FILTER(""), new Map(), { gave: "Mean 5 of 22.", quiet }));
    const line = card.element.querySelector<HTMLElement>(".st-quiet-said");
    expect([line?.hidden, line?.textContent, card.element.querySelector(".st-gave")?.nextElementSibling === line, card.element.classList.contains("st-quiet")]).toEqual([false, quiet, true, true]);
    card.show(shown(FILTER(""), new Map(), { gave: "Mean 5 of 22." }));
    expect([line?.hidden, card.element.classList.contains("st-quiet")]).toEqual([true, false]);
  });

  it("offers at its foot a button that opens what can be put in after it, and beside it one for what else can be done with it, each handing the step to what opens them; neither where none is offered", () => {
    const opened: string[] = [];
    const card = new StepCard("years", { add: (step) => opened.push(`add after ${step.node}`), more: (step) => opened.push(`more of ${step.node}`) });
    card.show(shown(FILTER(""), new Map(), { add: { label: "+ Add a step here", about: "Add a step here, after step 2" }, more: "More about step 2" }));
    expect([card.add.hidden, card.add.textContent, card.add.title, card.more.hidden, card.more.getAttribute("aria-label")]).toEqual([false, "+ Add a step here", "Add a step here, after step 2", false, "More about step 2"]);
    expect(card.element.lastElementChild).toBe(card.after);
    card.add.click();
    card.more.click();
    expect(opened).toEqual(["add after years", "more of years"]);
    card.show(shown(FILTER(""), new Map()));
    expect([card.add.hidden, card.more.hidden]).toEqual([true, true]);
  });
});
