// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Literal } from "../../../platform/blueprint/NodeKind";
import type { SentencePart } from "../../../platform/blueprint/sentenceOf";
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
/** The step as a reader reads it: its words, and in each box what it shows. */
const read = (card: StepCard) =>
  [...(card.element.querySelector(".st-sentence")?.childNodes ?? [])].map((child) => (child.nodeType === 3 ? child.textContent : `[${(child as Element).querySelector("select")?.value}]`)).join("");

afterEach(() => document.body.replaceChildren());

describe("a step of a blueprint, read as a sentence", () => {
  it("is numbered, and says its sentence with a box for each blank a hand writes and the rest as it reads; a part in brackets left unsaid says nothing", () => {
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
    card.show(shown(FILTER(""), controls));
    const column = card.element.querySelector<HTMLSelectElement>('[data-blank="column"] select');
    column?.focus();
    card.show(shown(FILTER(""), controls));
    expect(card.element.querySelector('[data-blank="column"] select'), "the same box").toBe(column);
    const focused = vi.spyOn(HTMLElement.prototype, "focus");
    card.show(shown(FILTER("days"), controls));
    expect(read(card)).toBe("Keep the rows where [whole] equals [days]");
    expect(document.activeElement?.closest("[data-blank]")?.getAttribute("data-blank")).toBe("column");
    expect(focused.mock.calls.at(-1)).toEqual([{ preventScroll: true }]);
    focused.mockRestore();
  });

  it("says under it what it gave, marked where it is trouble to mend, and draws a picture of what it worked out where it has one", () => {
    const card = new StepCard("trend");
    const gave = card.element.querySelector<HTMLElement>(".st-gave");
    const picture = card.element.querySelector<HTMLElement>(".st-picture");
    card.show(shown(FILTER(""), new Map(), { gave: "+5.65 days a decade, shown as Each decade.", picture: "<svg></svg>" }));
    expect([gave?.textContent, gave?.hidden, gave?.classList.contains("trouble"), picture?.hidden, picture?.innerHTML]).toEqual(["+5.65 days a decade, shown as Each decade.", false, false, false, "<svg></svg>"]);
    card.show(shown(FILTER(""), new Map(), { gave: "Choose where it reads its table from.", trouble: true }));
    expect([gave?.classList.contains("trouble"), picture?.hidden]).toEqual([true, true]);
    card.show(shown(FILTER(""), new Map()));
    expect(gave?.hidden, "nothing to say before it has run").toBe(true);
  });
});
