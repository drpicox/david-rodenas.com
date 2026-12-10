// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import type { Literal } from "../../blueprint/NodeKind";
import { controlFor } from "./controlFor";

const told: [Literal | undefined, boolean][] = [];
const changed = (value: Literal | undefined, done: boolean) => {
  told.push([value, done]);
};

describe("the control that sets one input", () => {
  it("is a list for a choice, offering the node's own pick when it may choose, and saying which it was", () => {
    const control = controlFor({ kind: "choice", choices: [{ value: "tx", label: "tx" }, { value: "tn", label: "tn" }] }, undefined, { style: "inline", optional: true, settled: "tx", label: "y", changed });
    const select = control.element as HTMLSelectElement;
    expect([...select.options].map((option) => option.textContent)).toEqual(["auto: tx", "tx", "tn"]);
    select.value = "tn";
    select.dispatchEvent(new Event("change"));
    select.value = "";
    select.dispatchEvent(new Event("change"));
    expect(told.splice(0)).toEqual([["tn", true], [undefined, true]]);
  });

  it("is two lists for a stretch of values, an end not written standing at the first or the last, and writes the two ends in the order the list has them", () => {
    const years = { kind: "span" as const, choices: ["2007", "2008", "2009", "2010"].map((value) => ({ value, label: value })) };
    const control = controlFor(years, "2008", { style: "inline", label: "value", changed });
    const [from, to] = [...control.element.querySelectorAll("select")] as HTMLSelectElement[];
    expect([from?.value, to?.value, from?.getAttribute("aria-label"), to?.getAttribute("aria-label")]).toEqual(["2008", "2010", "value, from", "value, to"]);
    to!.value = "2009";
    to!.dispatchEvent(new Event("change"));
    from!.value = "2010";
    from!.dispatchEvent(new Event("change"));
    expect(told.splice(0)).toEqual([["2008 2009", true], ["2009 2010", true]]);
    expect([from?.value, to?.value], "a stretch chosen backwards, shown the right way round").toEqual(["2009", "2010"]);
    control.show("2007 2008");
    expect([from?.value, to?.value]).toEqual(["2007", "2008"]);
  });

  it("says, to whoever points at it, what the data says of what it can be: where its numbers run", () => {
    const hint = "from 2007 to 2025, the values of year here";
    expect(controlFor({ kind: "choice", choices: [{ value: "2007", label: "2007" }], hint }, "2007", { style: "inline", label: "value", changed }).element.title).toBe(hint);
    expect(controlFor({ kind: "number", min: 1780, max: 2025, hint }, 1800, { style: "inline", label: "value", changed }).element.title).toBe(hint);
    expect(controlFor({ kind: "span", choices: [{ value: "2007", label: "2007" }], hint }, "", { style: "inline", label: "value", changed }).element.title).toBe(hint);
    expect(controlFor({ kind: "text" }, "", { style: "inline", label: "value", changed }).element.hasAttribute("title")).toBe(false);
  });

  it("is a box for yes or no", () => {
    const control = controlFor({ kind: "flag" }, true, { style: "inline", label: "fit", changed });
    const box = control.element as HTMLInputElement;
    expect(box.checked).toBe(true);
    box.checked = false;
    box.dispatchEvent(new Event("change"));
    expect(told.splice(0)).toEqual([[false, true]]);
  });

  it("is, on the board, a slider for a number with a range, saying the value as its editor says it while it moves", () => {
    const control = controlFor({ kind: "number", min: 0, max: 10, step: 1, show: (value) => `day ${value}` }, 3, { style: "dial", label: "commit", changed });
    const slider = control.element.querySelector("input") as HTMLInputElement;
    expect(control.element.querySelector("output")?.textContent).toBe("day 3");
    slider.value = "7";
    slider.dispatchEvent(new Event("input"));
    expect(control.element.querySelector("output")?.textContent).toBe("day 7");
    expect(told.splice(0)).toEqual([[7, false]]);
  });

  it("plays a dial with a range from where it stands to its end, step by step, and pauses when asked", async () => {
    const control = controlFor({ kind: "number", min: 0, max: 3, step: 1 }, 1, { style: "dial", label: "commit", changed });
    document.body.append(control.element);
    const play = control.element.querySelector("button.wb-play") as HTMLButtonElement;
    play.click();
    expect(play.textContent).toBe("❚❚");
    await new Promise((resolve) => setTimeout(resolve, 1300));
    expect(told.splice(0)).toEqual([[2, false], [3, true]]);
    expect(play.textContent).toBe("▶");
    play.click();
    play.click();
    expect(told.splice(0), "paused: the hand that played it let go, where it stood").toEqual([
      [0, false],
      [0, true],
    ]);
    control.element.remove();
  });

  it("shows, in a field for a number left empty, where its numbers run, which a finger cannot point at to be told: what the node chooses, where it chooses one, comes first", () => {
    const field = (editor: Parameters<typeof controlFor>[0], settled?: string) => controlFor(editor, undefined, { style: "inline", label: "value", changed, ...(settled !== undefined && { settled }) }).element as HTMLInputElement;
    expect(field({ kind: "number", min: 2007, max: 2025, step: 1 }, "").placeholder).toBe("2007 to 2025");
    expect(field({ kind: "number", min: -10, max: 22 }).placeholder).toBe("−10 to 22");
    expect(field({ kind: "number", min: 1990, max: 2030 }, "2000").placeholder).toBe("2000");
    expect(field({ kind: "number" }).placeholder).toBe("");
  });

  it("is a field for a number elsewhere, empty meaning the node chooses", () => {
    const control = controlFor({ kind: "number", step: 0.5 }, undefined, { style: "inline", optional: true, settled: "25", label: "threshold", changed });
    const field = control.element as HTMLInputElement;
    expect(field.placeholder).toBe("25");
    field.value = "22.5";
    field.dispatchEvent(new Event("input"));
    field.value = "";
    field.dispatchEvent(new Event("change"));
    expect(told.splice(0)).toEqual([[22.5, false], [undefined, true]]);
  });

  it("keeps what a hand is typing in a field for a number, read as the value it shows — 2.50 as 2.5 — and shows another value it is told, the keyboard left in it: what Undo put back", () => {
    const control = controlFor({ kind: "number" }, 2007, { style: "inline", label: "value", changed });
    const field = control.element as HTMLInputElement;
    document.body.append(field);
    field.focus();
    field.value = "2.50";
    control.show(2.5);
    expect(field.value).toBe("2.50");
    control.show(2007);
    expect([field.value, document.activeElement === field]).toEqual(["2007", true]);
    control.show(undefined);
    expect(field.value, "rubbed out, as the node chooses").toBe("");
    field.remove();
  });

  it("keeps what a hand is typing in a field for words, and shows other words it is told, the keyboard left in it", () => {
    for (const editor of [{ kind: "text" as const }, { kind: "text" as const, lines: 4 }]) {
      const control = controlFor(editor, "year", { style: "inline", label: "on", changed });
      const field = control.element as HTMLInputElement | HTMLTextAreaElement;
      document.body.append(field);
      field.focus();
      field.value = "year month";
      control.show("year month");
      expect(field.value).toBe("year month");
      control.show("year");
      expect([field.value, document.activeElement === field]).toEqual(["year", true]);
      field.remove();
    }
  });

  it("is a field for words, or a box of several lines when its editor asks for them", () => {
    const one = controlFor({ kind: "text" }, "year month", { style: "inline", label: "on", changed });
    expect((one.element as HTMLInputElement).value).toBe("year month");
    const many = controlFor({ kind: "text", lines: 4 }, "x, y", { style: "inline", label: "text", changed });
    expect(many.element.tagName).toBe("TEXTAREA");
    many.show("a, b");
    expect((many.element as HTMLTextAreaElement).value).toBe("a, b");
  });
});
