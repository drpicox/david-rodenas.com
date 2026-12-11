// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Vocabulary } from "../../plugin/Vocabulary";
import type { Draft } from "../OpenBlueprint";
import { type WorkbenchSaid, workbenchSaid } from "../said/workbenchSaid";
import { openTextPanel } from "./openTextPanel";

/** The text over a host, with what it was asked to apply and told to keep of what was typed, each time it was told; in the canvas's words, or those it is told. */
function opened(text: string, draft: Draft | null = null, closed: () => void = () => {}, chosen: readonly string[] = [], phrases: WorkbenchSaid = workbenchSaid) {
  const host = document.createElement("div");
  document.body.append(host);
  const applied: string[] = [];
  const kept: (Draft | null)[] = [];
  const close = openTextPanel(host, { text, draft, kit: aKit, chosen }, { applied: (written) => applied.push(written), kept: (what) => kept.push(what) }, closed, phrases);
  const area = host.querySelector("textarea") as HTMLTextAreaElement;
  const typed = (words: string) => {
    area.value = words;
    area.dispatchEvent(new Event("input"));
  };
  const button = (name: string) => [...host.querySelectorAll<HTMLButtonElement>(".wb-text-buttons button")].find((each) => each.textContent === name)!;
  const note = () => host.querySelector<HTMLElement>(".wb-text-draft");
  return { host, applied, kept, close, area, typed, button, note };
}

/** Other words for the parts of a blueprint, as a feature may bring them. */
const BOXES: Vocabulary = {
  node: { a: "a box", one: "box", many: "boxes" },
  input: { a: "a setting", one: "setting", many: "settings" },
  output: { a: "an answer", one: "answer", many: "answers" },
  pin: { a: "a dot", one: "dot", many: "dots" },
  wire: { a: "a connection", one: "connection", many: "connections", verb: "connect", done: "connected", from: "to", into: "to", outOf: "from" },
  dial: { a: "a setting", one: "setting", many: "settings", verb: "set", does: "sets", done: "set", asNode: "a Setting box" },
  canvas: { one: "drawing", the: "the drawing", on: "in the drawing" },
  board: { one: "answers", the: "the answers", on: "among the answers" },
};

/** Three nodes, the second on a line wider than any box it is shown in. */
const TEXT = 'n = nights\nbars = bars "A picture of the nights of every year, from the first to the last" table: n\nfit = trend table: n';
/** Where a line of a text begins, counted from one. */
const line = (text: string, at: number) => text.split("\n").slice(0, at - 1).join("\n").length + 1;


// A panel left open on the page would answer the next test's presses and Escape: off the page, it hears nothing.
afterEach(() => document.body.replaceChildren());

describe("the blueprint as text, in a panel", () => {
  /** Marta's, in the study of the blueprints: the text opened with the keyboard at the end of its last line, scrolled to the middle of it. */
  it("opens with the keyboard at the start of the line of the node chosen on the bench, the first of them in the text where several are, and at the start of the text where none is", () => {
    const caret = (chosen: readonly string[], draft: Draft | null = null) => {
      const { host, area } = opened(TEXT, draft, () => {}, chosen);
      const at = [document.activeElement === area, area.selectionStart, area.selectionEnd];
      host.remove();
      return at;
    };
    expect(caret(["fit"])).toEqual([true, line(TEXT, 3), line(TEXT, 3)]);
    expect(caret(["n"]), "on the first line").toEqual([true, 0, 0]);
    expect(caret(["fit", "bars"]), "the first in the text").toEqual([true, line(TEXT, 2), line(TEXT, 2)]);
    expect(caret([]), "none chosen").toEqual([true, 0, 0]);
    expect(caret(["gone"]), "one the text does not name").toEqual([true, 0, 0]);
    const typed = `# mine\n${TEXT}`;
    expect(caret(["fit"], { typed, over: TEXT }), "in what was typed and kept").toEqual([true, line(typed, 4), line(typed, 4)]);
  });

  /** Marta's again, as the review of the step that opened it at the line of the node chosen found: Throw away showed the text again with the keyboard at the end of its last line, scrolled to the middle of it. */
  it("puts the keyboard, once what was typed is thrown away, where the text opens: at the start of the line of the node chosen, in the text shown again, or at the start of the text where none is", () => {
    const thrown = (chosen: readonly string[], draft: Draft | null = null) => {
      const { host, area, typed, button } = opened(TEXT, draft, () => {}, chosen);
      if (!draft) typed(`${TEXT}\nm = nights`);
      button("Throw away").click();
      const at = [area.value === TEXT, document.activeElement === area, area.selectionStart, area.selectionEnd];
      host.remove();
      return at;
    };
    expect(thrown(["fit"])).toEqual([true, true, line(TEXT, 3), line(TEXT, 3)]);
    expect(thrown([]), "none chosen").toEqual([true, true, 0, 0]);
    expect(thrown(["fit"], { typed: `# mine\n${TEXT}`, over: TEXT }), "what was typed before, thrown away").toEqual([true, true, line(TEXT, 3), line(TEXT, 3)]);
  });

  /** A browser brings into view where the keyboard comes to, as it comes, and not where it is put once it is there: put after, the text stayed scrolled where the keyboard had been, 617 pixels to the right on Marta's phone, and a line Apply refused stayed out of sight. */
  it("puts the keyboard where it goes before it comes, so that a browser brings that into view: as the text opens, once what was typed is thrown away, and at the end of a line Apply refused", () => {
    const focus = HTMLElement.prototype.focus;
    const caretAsItCame: number[] = [];
    const focused = vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (this: HTMLElement, options?: FocusOptions) {
      if (this instanceof HTMLTextAreaElement) caretAsItCame.push(this.selectionStart);
      focus.call(this, options);
    });
    const { host, typed, button } = opened(TEXT, null, () => {}, ["fit"]);
    typed(`${TEXT}\nm = nights`);
    button("Throw away").click();
    typed("n = nights\nbars tabel: n\nfit = trend table: n");
    button("Apply").click();
    focused.mockRestore();
    expect(caretAsItCame).toEqual([line(TEXT, 3), line(TEXT, 3), "n = nights\nbars tabel: n".length]);
    host.remove();
  });

  it("shows the text, says by line what cannot be read as it is typed, and applies it, keeping nothing of what was typed", () => {
    const { host, applied, kept, typed, button } = opened("n = nights");
    expect((host.querySelector("textarea") as HTMLTextAreaElement).value).toBe("n = nights");
    typed("n = nights\nbars tabel: n");
    expect(host.querySelector(".wb-problems")?.textContent).toBe("line 2: bars takes no tabel");
    typed("n = nights\nbars table: n");
    button("Apply").click();
    expect([applied, kept]).toEqual([["n = nights\nbars table: n"], [null]]);
    expect(host.querySelector(".wb-text")).toBeNull();
    host.remove();
  });

  it("applies nothing while a line cannot be read: it stays open, says so where Apply is, over why, and leaves the keyboard at the end of the line, for a line dropped unseen is a line lost; typed into again, it no longer says so", () => {
    const { host, applied, kept, area, typed, button, note } = opened("n = nights", { typed: "n = nights\nm = nights", over: "n = nights" });
    const said = () => [...host.querySelectorAll(".wb-problems li")].map((each) => each.textContent);
    typed('n = nights\nreadout "Oops\nbars table: n');
    button("Apply").click();
    expect([applied, kept, host.querySelector(".wb-text") !== null, note()?.textContent]).toEqual([[], [], true, workbenchSaid.draft(false)]);
    expect(said()).toEqual([workbenchSaid.notApplied(2), "line 2: a quote is not closed"]);
    expect([document.activeElement, area.selectionStart, area.selectionEnd]).toEqual([area, 24, 24]);
    typed('n = nights\nreadout "Oops"\nbars table: n');
    expect(said()).toEqual([]);
    button("Apply").click();
    expect(applied).toEqual(['n = nights\nreadout "Oops"\nbars table: n']);
    host.remove();
  });

  /** What the review of the blueprints' words found: under plain words, the text said a line took a table wired from a node. */
  it("says what cannot be read in the words the bench is told for the parts of a blueprint, as the canvas says it in its own", () => {
    const text = "n = nights\nb = bars table: nowhere\n42\nm = nights D5";
    const said = (phrases: WorkbenchSaid) => {
      const { host, typed } = opened("n = nights", null, () => {}, [], phrases);
      typed(text);
      const lines = [...host.querySelectorAll(".wb-problems li")].map((each) => each.textContent);
      host.remove();
      return lines;
    };
    expect(said(workbenchSaid)).toEqual(["line 2: table takes a table, wired from a node: nowhere names none", "line 3: a line names a kind of node, as in: heat = weather-months station: D5", "line 4: D5 is not an input and its value, as in: station: D5"]);
    expect(said(workbenchSaid.in(BOXES))).toEqual(["line 2: table takes a table, connected to a box: nowhere names none", "line 3: a line names a kind of box, as in: heat = weather-months station: D5", "line 4: D5 is not a setting and its value, as in: station: D5"]);
  });

  it("names, where several lines cannot be read, the first of them, whatever is wrong with each", () => {
    const { host, typed, button } = opened("n = nights");
    typed('n = nights\nbars tabel: n\nreadout "Oops');
    button("Apply").click();
    expect(host.querySelector(".wb-problems li")?.textContent).toBe(workbenchSaid.notApplied(2));
    host.remove();
  });

  it("closes applying nothing, by Escape or by Close, and keeps what was typed, with the text it was typed over, to be shown again", () => {
    for (const shut of ["Escape", "Close", "put away"]) {
      const { host, applied, kept, close, area, typed, button } = opened("n = nights");
      typed("n = nights\nbars table: n");
      if (shut === "Escape") area.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      else if (shut === "Close") button("Close").click();
      else close();
      expect([host.querySelector(".wb-text"), applied, kept], shut).toEqual([null, [], [{ typed: "n = nights\nbars table: n", over: "n = nights" }]]);
      host.remove();
    }
  });

  it("stays at a press elsewhere, which is a look at what it says or at what it would change, and closes at an Escape nothing else answered, wherever the keyboard is, keeping what was typed", () => {
    let closed = 0;
    const { host, kept, typed } = opened("n = nights", null, () => (closed += 1));
    typed("n = nights\nbars table: n");
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect([host.querySelector(".wb-text") !== null, closed], "a press elsewhere").toEqual([true, 0]);
    (document.activeElement as HTMLElement | null)?.blur();
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect([host.querySelector(".wb-text"), closed, kept], "Escape on the page").toEqual([null, 1, [{ typed: "n = nights\nbars table: n", over: "n = nights" }]]);
    host.remove();
  });

  it("keeps nothing when nothing was typed, or what was typed is the text again", () => {
    const { host, kept, typed, button } = opened("n = nights");
    typed("n = nights\n");
    typed("n = nights");
    button("Close").click();
    expect(kept).toEqual([null]);
    host.remove();
  });

  it("opens with what was typed before in its place, saying it is not applied, and whether the blueprint changed since; Throw away shows the text as it is and keeps nothing", () => {
    const before = opened("n = nights", { typed: "n = nights\nbars table: n", over: "n = nights" });
    expect([before.area.value, before.note()?.hidden, before.note()?.textContent, before.button("Throw away").disabled]).toEqual(["n = nights\nbars table: n", false, workbenchSaid.draft(false), false]);
    before.button("Throw away").click();
    expect([before.area.value, before.note()?.hidden, before.button("Throw away").disabled, before.kept, document.activeElement]).toEqual(["n = nights", true, true, [null], before.area]);
    before.button("Close").click();
    expect(before.kept).toEqual([null, null]);
    before.host.remove();
    const since = opened("m = nights", { typed: "n = nights\nbars table: n", over: "n = nights" });
    expect(since.note()?.textContent).toBe(workbenchSaid.draft(true));
    since.button("Close").click();
    expect(since.kept, "still typed over what it was typed over").toEqual([{ typed: "n = nights\nbars table: n", over: "n = nights" }]);
    since.host.remove();
  });

  it("offers nothing to throw away until something is typed", () => {
    const { host, button, typed } = opened("n = nights");
    expect(button("Throw away").disabled).toBe(true);
    typed("n = nights\nm = nights");
    expect(button("Throw away").disabled).toBe(false);
    host.remove();
  });

  it("closes on Escape pressed anywhere in it, on its buttons as in its text, and says it closed, whichever way it did", () => {
    let closed = 0;
    const first = opened("n = nights", null, () => (closed += 1));
    first.button("Apply").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect([first.host.querySelector(".wb-text"), closed], "Escape on Apply").toEqual([null, 1]);
    first.close();
    expect([closed, first.kept], "closed again, as a bench putting away what it thinks open").toEqual([1, [null]]);
    const second = opened("n = nights", null, () => (closed += 1));
    second.typed("m = nights");
    second.button("Apply").click();
    second.close();
    expect([closed, second.kept], "applied, and closed again: nothing kept").toEqual([2, [null]]);
    first.host.remove();
    second.host.remove();
  });
});
