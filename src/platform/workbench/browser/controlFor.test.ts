// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import type { Literal } from "../../blueprint/NodeKind";
import { controlFor } from "./controlFor";

const told: [Literal | undefined, boolean][] = [];
const changed = (value: Literal | undefined, done: boolean) => {
  told.push([value, done]);
};

/** What the page watches to be on screen, which the test says whether it is: each watch, what it watches, and whether it was let go of. */
interface Watch {
  element?: Element;
  readonly seen: (entries: { isIntersecting: boolean }[]) => void;
  over: boolean;
}

/** The browser's timers, which the test moves on, and what is on screen, which it says: undone by `vi.useRealTimers` and `vi.unstubAllGlobals`. */
function watchedOnScreen(): Watch[] {
  const watching: Watch[] = [];
  vi.useFakeTimers();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      private readonly held: Watch;
      constructor(seen: Watch["seen"]) {
        this.held = { seen, over: false };
        watching.push(this.held);
      }
      observe(element: Element) {
        this.held.element = element;
      }
      disconnect() {
        this.held.over = true;
      }
    },
  );
  return watching;
}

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

  it("calls a choice of nothing what whoever offers it says it is, where the node does without rather than choosing for itself: in a sentence, nothing at all", () => {
    const select = controlFor({ kind: "choice", choices: [{ value: "whole", label: "whole" }] }, undefined, { style: "inline", optional: true, nothing: "", label: "faint unless", changed }).element as HTMLSelectElement;
    expect([...select.options].map((option) => [option.value, option.textContent])).toEqual([
      ["", ""],
      ["whole", "whole"],
    ]);
    expect(select.value).toBe("");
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

  /** A dial typed 1 while it turned nothing, then wired into a fitted line, drew the line with its box left empty. */
  it("ticks its box for yes or no wherever a run hands yes on: yes, true, on and 1, written as words or not; and shown another value, ticks it as a run would", () => {
    const ticked = (value: Literal) => (controlFor({ kind: "flag" }, value, { style: "dial", label: "fit", changed }).element as HTMLInputElement).checked;
    expect([true, "yes", "on", "1", 1].map(ticked)).toEqual([true, true, true, true, true]);
    expect([false, "no", "0", 0, "maybe"].map(ticked)).toEqual([false, false, false, false, false]);
    const control = controlFor({ kind: "flag" }, false, { style: "dial", label: "fit", changed });
    control.show("1");
    const shown = [(control.element as HTMLInputElement).checked];
    control.show("maybe");
    expect([...shown, (control.element as HTMLInputElement).checked]).toEqual([true, false]);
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

  it("plays a dial with a range from where it stands to its end, step by step, and pauses when asked", () => {
    // The browser's timers, moved on by the test rather than waited for: a second and a third of waiting, which a busy machine stretched past the step it waited for.
    vi.useFakeTimers();
    try {
      const control = controlFor({ kind: "number", min: 0, max: 3, step: 1 }, 1, { style: "dial", label: "commit", changed });
      document.body.append(control.element);
      const play = control.element.querySelector("button.wb-play") as HTMLButtonElement;
      play.click();
      expect(play.textContent).toBe("❚❚");
      vi.advanceTimersByTime(1300);
      expect(told.splice(0)).toEqual([[2, false], [3, true]]);
      expect(play.textContent).toBe("▶");
      play.click();
      play.click();
      expect(told.splice(0), "paused: the hand that played it let go, where it stood").toEqual([
        [0, false],
        [0, true],
      ]);
      control.element.remove();
    } finally {
      vi.useRealTimers();
    }
  });

  /** Each step it plays runs the blueprint again: scrolled away, that would be every node it turns run for nobody, as a planet scrolled past is still drawn. */
  it("plays only while it is on screen: scrolled away, it waits where it stands, and goes on once it is back; and no longer watches once it is paused", () => {
    const watching = watchedOnScreen();
    try {
      const control = controlFor({ kind: "number", min: 0, max: 10, step: 1 }, 0, { style: "dial", label: "year", changed });
      document.body.append(control.element);
      const play = control.element.querySelector("button.wb-play") as HTMLButtonElement;
      play.click();
      vi.advanceTimersByTime(600);
      expect(told.splice(0)).toEqual([[1, false]]);
      watching[0]?.seen([{ isIntersecting: false }]);
      vi.advanceTimersByTime(3000);
      expect([told.splice(0), play.textContent], "scrolled away: nothing played, and still playing").toEqual([[], "❚❚"]);
      watching[0]?.seen([{ isIntersecting: true }]);
      vi.advanceTimersByTime(600);
      expect(told.splice(0), "back in view: on from where it waited").toEqual([[2, false]]);
      play.click();
      expect([told.splice(0), watching.map((one) => one.over)]).toEqual([[[2, true]], [true]]);
      // Played again, and taken off the page out of sight, as a dial taken off the board is: it stops, rather than wait for ever.
      play.click();
      watching[1]?.seen([{ isIntersecting: false }]);
      control.element.remove();
      vi.advanceTimersByTime(600);
      expect([told.splice(0), watching.map((one) => one.over), play.textContent]).toEqual([[], [true, true], "▶"]);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  /**
   * A reader who scrolls from the board to the canvas watches the dial's own
   * node there take each step it plays: waiting while the dial alone was out
   * of sight, it froze the blueprint under their eyes, with nothing on
   * screen to say why. Out of sight is the whole bench out of sight.
   */
  it("plays while any of the bench it stands on is on screen, its canvas as much as its board; standing on none, while it is itself", () => {
    const watching = watchedOnScreen();
    try {
      const board = document.createElement("aside");
      const bench = document.createElement("div");
      bench.dataset["bench"] = "workbench";
      bench.append(document.createElement("div"), board);
      document.body.append(bench);
      const control = controlFor({ kind: "number", min: 0, max: 10, step: 1 }, 0, { style: "dial", label: "year", changed });
      board.append(control.element);
      control.element.querySelector<HTMLButtonElement>("button.wb-play")?.click();
      expect(watching[0]?.element, "the bench, board and canvas").toBe(bench);
      const alone = controlFor({ kind: "number", min: 0, max: 10, step: 1 }, 0, { style: "dial", label: "year", changed });
      document.body.append(alone.element);
      alone.element.querySelector<HTMLButtonElement>("button.wb-play")?.click();
      expect(watching[1]?.element, "the dial").toBe(alone.element.querySelector("input"));
      bench.remove();
      alone.element.remove();
      vi.advanceTimersByTime(600);
      told.length = 0;
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  /**
   * Set otherwise while it plays — typed into the dial's own node on the
   * canvas, taken back by Undo, Reset — the dial holds what the reader chose
   * last, which playing on wrote over: at once where it was seen, and where
   * it waited out of sight, once it was back, the reader having seen their
   * value take and then lost it, with nothing said.
   */
  it("stops where its dial is set otherwise while it plays, seen or waiting out of sight, and shows what it was set to; shown what it played itself, it plays on", () => {
    const watching = watchedOnScreen();
    try {
      const heard: [Literal | undefined, boolean][] = [];
      // Each value told is shown back, as the bench shows a dial what it holds once it has written it.
      const control = controlFor({ kind: "number", min: 0, max: 10, step: 1 }, 0, {
        style: "dial",
        label: "year",
        changed: (value, done) => {
          heard.push([value, done]);
          control.show(value);
        },
      });
      document.body.append(control.element);
      const play = control.element.querySelector("button.wb-play") as HTMLButtonElement;
      const slider = control.element.querySelector("input") as HTMLInputElement;
      const stands = () => [slider.value, control.element.querySelector("output")?.textContent, play.textContent];
      play.click();
      // Drawn again before its first step, a file come: shown what it holds still.
      control.show(0);
      vi.advanceTimersByTime(600);
      expect([heard.splice(0), stands()], "shown what it played itself").toEqual([[[1, false]], ["1", "1", "❚❚"]]);
      control.show(6);
      vi.advanceTimersByTime(3000);
      expect([heard.splice(0), stands(), watching[0]?.over], "set otherwise where it is seen").toEqual([[], ["6", "6", "▶"], true]);
      play.click();
      vi.advanceTimersByTime(600);
      watching[1]?.seen([{ isIntersecting: false }]);
      control.show(3);
      watching[1]?.seen([{ isIntersecting: true }]);
      vi.advanceTimersByTime(3000);
      expect([heard.splice(0), stands(), watching[1]?.over], "set otherwise while it waited out of sight").toEqual([[[7, false]], ["3", "3", "▶"], true]);
      control.element.remove();
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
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

  /** Words put into a field as a browser tells it: what it holds after, and what was done — a letter typed, a line ended, a paste. */
  const put = (field: HTMLInputElement | HTMLTextAreaElement, value: string, inputType: string) => {
    if (inputType.startsWith("insertFrom")) field.dispatchEvent(new InputEvent("beforeinput", { inputType, bubbles: true, cancelable: true }));
    field.value = value;
    field.dispatchEvent(new InputEvent("input", { inputType, bubbles: true }));
  };

  it("lets go, in a box of several lines, at each line ended and around each paste: what is typed on a line is one thing done, which Undo takes back, and a paste another, so that typing a table by hand is never all taken back at once", () => {
    for (const editor of [{ kind: "text" as const, lines: 4 }, { kind: "text" as const, lines: 5, pasted: true }]) {
      const control = controlFor(editor, "", { style: "inline", label: "text", changed });
      const box = control.element.querySelector("textarea") ?? (control.element as HTMLTextAreaElement);
      document.body.append(control.element);
      put(box, "a", "insertText");
      put(box, "a\n", "insertLineBreak");
      put(box, "a\nb", "insertText");
      put(box, "a\nb1\n2", "insertFromPaste");
      expect(told.splice(0), editor.pasted ? "pasted" : "lines").toEqual([
        ["a", false],
        ["a\n", true],
        ["a\nb", false],
        ["a\nb", true],
        ["a\nb1\n2", true],
      ]);
      put(box, "x", "insertFromPaste");
      expect(told.splice(0), "a paste with nothing typed since the last").toEqual([["x", true]]);
      control.element.remove();
      const fresh = controlFor(editor, "", { style: "inline", label: "text", changed }).element;
      put(fresh.querySelector("textarea") ?? (fresh as HTMLTextAreaElement), "y", "insertFromPaste");
      expect(told.splice(0), "a paste before anything was typed").toEqual([["y", true]]);
    }
    const one = controlFor({ kind: "text" }, "", { style: "inline", label: "on", changed }).element as HTMLInputElement;
    put(one, "year", "insertFromPaste");
    put(one, "year month", "insertText");
    expect(told.splice(0), "a field of one line is let go of when it is left").toEqual([
      ["year", false],
      ["year month", false],
    ]);
  });

  it("tells, of a field for words an input may be left without, that it is left without once it is emptied, so that the node reads what it would of itself; and of one it may not, that it holds no words", () => {
    const optional = controlFor({ kind: "text" }, "year", { style: "inline", optional: true, settled: "month", label: "on", changed }).element as HTMLInputElement;
    put(optional, "years", "insertText");
    put(optional, "", "deleteContentBackward");
    const needed = controlFor({ kind: "text" }, "year", { style: "inline", label: "on", changed }).element as HTMLInputElement;
    put(needed, "", "deleteContentBackward");
    expect(told.splice(0)).toEqual([
      ["years", false],
      [undefined, false],
      ["", false],
    ]);
  });

  /** A browser runs the lines of words given to a field of one line together, and a hand writing there wrote them so for good: the review of a caption found two sentences glued into one. */
  it("shows, in a field of one line, words written on several on one, a space where each line ended, so that what a hand writes there joins none of them; a box of several lines keeps them", () => {
    const one = controlFor({ kind: "text" }, "Faint: not measured whole.\nThe line: the whole years.", { style: "inline", label: "caption", changed });
    const field = one.element as HTMLInputElement;
    expect(field.value).toBe("Faint: not measured whole. The line: the whole years.");
    put(field, `${field.value} Mine.`, "insertText");
    field.dispatchEvent(new Event("change"));
    expect(told.splice(0).at(-1)).toEqual(["Faint: not measured whole. The line: the whole years. Mine.", true]);
    one.show("Two.\nLines.");
    expect(field.value, "shown again").toBe("Two. Lines.");
    const many = controlFor({ kind: "text", lines: 4 }, "Two.\nLines.", { style: "inline", label: "text", changed });
    expect((many.element as HTMLTextAreaElement).value).toBe("Two.\nLines.");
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

/**
 * A table pasted into a box that holds one already went where a tap had
 * left the caret, into the middle of it, and the two read as neither. The
 * table there is there to be replaced: the first time the box is reached it
 * is chosen whole, so that a paste takes its place, and a button clears it.
 */
describe("the box a table is pasted into", () => {
  const TABLE = "year, value\n2024, 1\n2025, 2";
  const pasted = (value: string | undefined, settled?: string) => {
    const control = controlFor({ kind: "text", lines: 5, pasted: true }, value, { style: "inline", optional: true, label: "text", changed, ...(settled !== undefined && { settled }) });
    document.body.append(control.element);
    const box = control.element.querySelector("textarea") as HTMLTextAreaElement;
    const clear = [...control.element.querySelectorAll("button")].find((button) => button.textContent === "Clear") as HTMLButtonElement;
    return { control, box, clear };
  };
  const chosen = (box: HTMLTextAreaElement) => [box.selectionStart, box.selectionEnd];

  /**
   * A reader who tapped the box, then the words above it, and the box again
   * to paste, as one goes off to copy a table and comes back, found the
   * caret in the middle of the sample, where the paste went: the whole
   * table was chosen only the first time the box was reached.
   */
  it("chooses the whole table whenever it is reached until a hand writes in it, so that a paste takes its place however often the reader comes and goes; written in, it leaves the caret where it is put, until it is shown a table the hand did not write, as Undo brings back the one there was", () => {
    const { control, box } = pasted(TABLE);
    expect([box.getAttribute("spellcheck"), box.getAttribute("wrap")], "a table is no prose: none of its words marked as misspelt, and each line of the box a row, however long, so that a line named by its number is the line counted").toEqual(["false", "off"]);
    box.focus();
    expect(chosen(box)).toEqual([0, TABLE.length]);
    box.blur();
    box.setSelectionRange(5, 5);
    box.focus();
    expect(chosen(box), "reached again, nothing written").toEqual([0, TABLE.length]);
    const typed = "year\tvalue\n2019\t3";
    box.value = typed;
    box.dispatchEvent(new Event("input"));
    expect(told.splice(0)).toEqual([[typed, false]]);
    box.blur();
    control.show(typed);
    box.setSelectionRange(5, 5);
    box.focus();
    expect(chosen(box), "written in, and shown what was written").toEqual([5, 5]);
    box.blur();
    control.show(TABLE);
    box.setSelectionRange(5, 5);
    box.focus();
    expect(chosen(box), "shown the table there was").toEqual([0, TABLE.length]);
    control.element.remove();
  });

  /** A press on the box, as a browser makes one: the keyboard given to the box, unless it has it; then, before it is let go, the caret put, or a choice drawn, where the hand let go. */
  const pressed = (box: HTMLTextAreaElement, from: number, to = from) => {
    box.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    if (document.activeElement !== box) box.focus();
    box.setSelectionRange(from, to);
    const letGo = new MouseEvent("mouseup", { bubbles: true, cancelable: true });
    box.dispatchEvent(letGo);
    return letGo;
  };
  /** A press begun somewhere else and let go on the box, which moves no caret in it. */
  const letGoOn = (box: HTMLTextAreaElement) => box.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true }));

  /** A browser puts the caret where the press let go once the press has given the box the keyboard: a press that reaches it leaves the whole table chosen. */
  it("keeps the whole table chosen when a press reached it, where the press would have left the caret, though not where the hand drew a choice of its own, nor at a press on it while it has the keyboard, nor once a hand wrote in it", () => {
    const { control, box } = pasted(TABLE);
    expect(pressed(box, 9).defaultPrevented, "nothing more done with the press: the browser leaves the choice as it is").toBe(true);
    expect(chosen(box)).toEqual([0, TABLE.length]);
    pressed(box, 9);
    expect(chosen(box), "a press while it has the keyboard is the hand's own").toEqual([9, 9]);
    letGoOn(box);
    expect(chosen(box), "and so is one let go on it that began elsewhere").toEqual([9, 9]);
    box.blur();
    expect(pressed(box, 9).defaultPrevented, "reached again by a press, nothing written").toBe(true);
    expect(chosen(box)).toEqual([0, TABLE.length]);
    box.value = `${TABLE}\n2026, 3`;
    box.dispatchEvent(new Event("input"));
    expect(told.splice(0)).toEqual([[`${TABLE}\n2026, 3`, false]]);
    box.blur();
    expect([pressed(box, 9).defaultPrevented, ...chosen(box)], "reached again once a hand wrote in it").toEqual([false, 9, 9]);
    control.element.remove();
    const tapped = pasted(TABLE);
    expect(pressed(tapped.box, 0, TABLE.length).defaultPrevented, "a finger's tap, let go with the whole table still chosen, is done with too: a browser might otherwise leave a caret where it let go").toBe(true);
    expect(chosen(tapped.box)).toEqual([0, TABLE.length]);
    tapped.control.element.remove();
    const drawing = pasted(TABLE);
    pressed(drawing.box, 9, 13);
    expect(chosen(drawing.box), "a choice drawn by the press that reached it").toEqual([9, 13]);
    drawing.control.element.remove();
    const untouched = pasted(TABLE);
    untouched.box.setSelectionRange(5, 5);
    letGoOn(untouched.box);
    expect(chosen(untouched.box), "a press begun elsewhere and let go on a box never reached").toEqual([5, 5]);
    untouched.control.element.remove();
  });

  it("clears the table at a press, leaving the keyboard in the box to paste another, and tells it empty: a table cleared holds nothing, not the one the node starts with", () => {
    const { control, box, clear } = pasted(TABLE);
    expect([clear.disabled, clear.getAttribute("aria-label")]).toEqual([false, "Clear text"]);
    clear.click();
    expect([box.value, document.activeElement === box, clear.disabled]).toEqual(["", true, true]);
    expect(told.splice(0)).toEqual([["", true]]);
    box.value = "a\n1";
    box.dispatchEvent(new Event("input"));
    expect(clear.disabled, "something to clear again").toBe(false);
    box.value = "";
    box.dispatchEvent(new Event("change"));
    expect(told.splice(0), "emptied by hand, it is as empty").toEqual([["a\n1", false], ["", true]]);
    control.element.remove();
  });

  it("shows, where nothing is written, the table the node reads there, chosen whole as any other; and, the keyboard in it, another table it is told, as Undo brings one back", () => {
    const { control, box, clear } = pasted(undefined, TABLE);
    expect(box.value).toBe(TABLE);
    box.focus();
    expect(chosen(box)).toEqual([0, TABLE.length]);
    control.show("");
    expect([box.value, clear.disabled, document.activeElement === box]).toEqual(["", true, true]);
    control.show(undefined);
    expect([box.value, clear.disabled]).toEqual([TABLE, false]);
    control.element.remove();
  });
});
