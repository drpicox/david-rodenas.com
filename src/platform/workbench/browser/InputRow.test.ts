// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { el } from "../../browser/el";
import type { Literal } from "../../blueprint/NodeKind";
import type { Resolved } from "../../blueprint/run/resolvedEditor";
import { InputRow } from "./InputRow";

const told: [Literal | undefined, boolean][] = [];
const changed = (value: Literal | undefined, done: boolean) => {
  told.push([value, done]);
};
const choice = (...values: string[]): Resolved => ({ kind: "choice", choices: values.map((value) => ({ value, label: value })) });
const YEARS = choice("2007", "2015", "2025");
const WHOLE = choice("yes", "no");

/** A row in a cell on the page, as a node's or a dial's is, and how to show it an input. */
function row() {
  const cell = el("span", { class: "cell" });
  document.body.append(cell);
  const input = new InputRow(cell);
  const show = (editor: Resolved, value: Literal | undefined, more: { settled?: string; nothing?: string; optional?: boolean; style?: "inline" | "dial"; beside?: () => HTMLElement[] } = {}) =>
    input.show({
      editor,
      value,
      options: { style: more.style ?? "inline", label: "value", changed, ...(more.settled !== undefined && { settled: more.settled }), ...(more.nothing !== undefined && { nothing: more.nothing }), ...(more.optional && { optional: true }) },
      ...(more.beside && { beside: more.beside }),
    });
  return { cell, input, show };
}

afterEach(() => {
  document.body.replaceChildren();
  told.splice(0);
});

describe("an input written by hand, in a row of a bench", () => {
  it("is the control its editor asks for, with what stands beside it, and tells what is written there", () => {
    const { cell, show } = row();
    show(YEARS, "2015", { beside: () => [el("button", { type: "button", "aria-label": "Put value on the board as a dial" }, "◉")] });
    const list = cell.querySelector("select") as HTMLSelectElement;
    expect([list.value, cell.querySelector("button")?.textContent]).toEqual(["2015", "◉"]);
    list.value = "2025";
    list.dispatchEvent(new Event("change"));
    expect(told).toEqual([["2025", true]]);
  });

  it("keeps its control while it is written the same way, and shows it what the input holds", () => {
    const { cell, show } = row();
    show(YEARS, "2015");
    const list = cell.querySelector("select");
    show(YEARS, "2025");
    expect([cell.querySelector("select"), list?.value]).toEqual([list, "2025"]);
    show(WHOLE, "yes");
    expect(cell.querySelector("select"), "written another way, with no hand in it, it is built again").not.toBe(list);
  });

  it("is built again where a choice of nothing is called otherwise: auto, where the node chooses, or nothing at all, where it does without", () => {
    const { cell, show } = row();
    show(WHOLE, undefined, { optional: true });
    show(WHOLE, undefined, { optional: true, nothing: "" });
    expect(cell.querySelector("option")?.textContent).toBe("");
  });

  it("keeps a field a hand is typing in, though what the node settled on, or where its numbers run, changed: built again, it would take the caret from under the hand; it is shown what the input holds, what Undo put back", () => {
    const { cell, show } = row();
    show({ kind: "number", min: 1990, max: 2030 }, 2015, { settled: "2015" });
    const field = cell.querySelector("input") as HTMLInputElement;
    field.focus();
    show({ kind: "number", min: 1990, max: 2025 }, undefined, { settled: "2000" });
    expect([cell.querySelector("input"), field.value, document.activeElement]).toEqual([field, "", field]);
    show({ kind: "text" }, "year", { settled: "" });
    const words = cell.querySelector("input") as HTMLInputElement;
    words.focus();
    show({ kind: "text" }, "year month", { settled: "year" });
    expect([cell.querySelector("input"), words.value, document.activeElement]).toEqual([words, "year month", words]);
  });

  it("is built again under a hand once it is written another way — a list of other values, a slider become a list, a field become a list — and hands it the keyboard: none of them has a caret to lose, and the one there could not show what the input holds", () => {
    const { cell, show } = row();
    show(YEARS, "2015");
    (cell.querySelector("select") as HTMLSelectElement).focus();
    show(WHOLE, "yes");
    const list = cell.querySelector("select") as HTMLSelectElement;
    expect([list.value, [...list.options].map((option) => option.value), document.activeElement]).toEqual(["yes", ["yes", "no"], list]);

    show({ kind: "number", min: 1, max: 12, step: 1 }, 7, { style: "dial" });
    (cell.querySelector('input[type="range"]') as HTMLInputElement).focus();
    show(choice("winter", "summer"), "summer", { style: "dial" });
    const season = cell.querySelector("select") as HTMLSelectElement;
    expect([season.value, cell.querySelector("output"), document.activeElement]).toEqual(["summer", null, season]);

    show({ kind: "number" }, 2015);
    (cell.querySelector("input") as HTMLInputElement).focus();
    show(WHOLE, "no");
    expect([(cell.querySelector("select") as HTMLSelectElement).value, document.activeElement]).toEqual(["no", cell.querySelector("select")]);
  });

  it("hands the keyboard to what has the name of what it was on, where it is built again under a hand: the button beside it, or the end of a stretch", () => {
    const { cell, show } = row();
    const promote = () => [el("button", { type: "button", "aria-label": "Put value on the board as a dial" }, "◉")];
    show(YEARS, "2015", { beside: promote });
    (cell.querySelector("button") as HTMLButtonElement).focus();
    show(WHOLE, "yes", { beside: promote });
    expect(document.activeElement).toBe(cell.querySelector("button"));
    show({ kind: "span", choices: YEARS.kind === "choice" ? YEARS.choices : [] }, "2007 2015");
    (cell.querySelector('select[aria-label="value, to"]') as HTMLSelectElement).focus();
    show({ kind: "span", choices: [{ value: "2015", label: "2015" }, { value: "2025", label: "2025" }] }, "2015 2025");
    expect([document.activeElement?.getAttribute("aria-label"), (document.activeElement as HTMLSelectElement).value]).toEqual(["value, to", "2025"]);
  });

  it("hands the keyboard over where the control stands, without moving the page or the canvas to it: the hand is already there", () => {
    const { cell, show } = row();
    show(YEARS, "2015");
    (cell.querySelector("select") as HTMLSelectElement).focus();
    const focused = vi.spyOn(HTMLElement.prototype, "focus");
    show(WHOLE, "yes");
    expect(focused.mock.calls).toEqual([[{ preventScroll: true }]]);
    focused.mockRestore();
  });

  it("hears nothing more of a control it took away: what a field tells as it goes, under a hand, would write what Undo took back", () => {
    const { cell, show } = row();
    show({ kind: "number" }, 2015);
    const field = cell.querySelector("input") as HTMLInputElement;
    field.focus();
    show(WHOLE, "yes");
    field.dispatchEvent(new Event("change"));
    expect(told).toEqual([]);
  });

  /**
   * Clear leaves the keyboard in the box for the paste. Were the box given it
   * only after the bench was told, a bench that showed the input written
   * another way as it was told — what the node settles on once it holds
   * nothing — would have built the box again with no hand in it, and the
   * keyboard would go to a box no longer there.
   */
  it("keeps a box a table is pasted into, cleared, with the keyboard in it, though the bench shows the input written another way as it is told", () => {
    const cell = el("span", { class: "cell" });
    document.body.append(cell);
    const input = new InputRow(cell);
    const shown = (value: string, settled: string) =>
      input.show({ editor: { kind: "text", lines: 5, pasted: true }, value, options: { style: "inline", label: "text", settled, changed: (written) => shown(String(written), "nothing") } });
    shown("year, value\n2024, 1", "year, value");
    const box = cell.querySelector("textarea");
    [...cell.querySelectorAll("button")].find((button) => button.textContent === "Clear")?.click();
    expect([cell.querySelector("textarea"), box?.value, document.activeElement]).toEqual([box, "", box]);
  });

  it("has nothing written by hand once a wire writes the input, and is built anew when a hand writes it again", () => {
    const { cell, input, show } = row();
    show(YEARS, "2015");
    const list = cell.querySelector("select");
    input.clear();
    expect(cell.childElementCount).toBe(0);
    show(YEARS, "2015");
    expect(cell.querySelector("select")).not.toBe(list);
  });
});
