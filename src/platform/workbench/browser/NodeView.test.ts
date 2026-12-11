// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Literal } from "../../blueprint/NodeKind";
import type { Resolved } from "../../blueprint/resolvedEditor";
import { workbenchSaid } from "../workbenchSaid";
import { NodeView } from "./NodeView";

const written: [string, string, Literal | undefined, boolean][] = [];
const promoted: string[] = [];
const renamed: string[] = [];
const view = () => new NodeView(aKit, "b", { write: (node, pin, value, done) => written.push([node, pin, value, done]), promote: (_node, pin) => promoted.push(pin), rename: (_node, title) => renamed.push(title), peek: () => {}, takeOut: () => {} }, workbenchSaid);
const columns = { kind: "choice" as const, choices: [{ value: "year", label: "year" }, { value: "nights", label: "nights" }] };

describe("one node on the canvas", () => {
  it("is drawn as its kind is: a title, its outputs, its inputs with a control each, and a foot", () => {
    const shown = view();
    shown.show({ node: { id: "b", kind: "bars", x: 40, y: 80, values: {} }, result: { state: "missing", pins: ["table"] }, wiredIn: new Set(), wiredOut: new Set(), editors: new Map([["x", columns]]), selected: true });
    const element = shown.element;
    expect(element.className).toBe("wb-node wb-role-paint selected trouble");
    expect([element.style.left, element.style.top]).toEqual(["40px", "80px"]);
    expect(element.querySelector(".wb-title")?.textContent).toBe("Bars");
    expect([...element.querySelectorAll(".wb-in .wb-label")].map((label) => label.textContent)).toEqual(["table", "x", "height", "faint unless", "fitted line", "caption"]);
    expect(element.querySelector(".wb-foot")?.textContent).toBe("choose where it reads its table from");
  });

  it("says at its foot what it is handed to say in place of what came out, as a dial says its value by name, in no trouble; but why, where it did not answer", () => {
    const shown = new NodeView(aKit, "where", { write: () => {}, promote: () => {}, rename: () => {}, peek: () => {}, takeOut: () => {} }, workbenchSaid);
    const dial = { id: "where", kind: "dial", x: 0, y: 0, values: { value: "X4" } };
    const said = () => [shown.element.querySelector(".wb-foot")?.textContent, shown.element.classList.contains("trouble")];
    shown.show({ node: dial, result: { state: "done", inputs: {}, outputs: { value: "X4" }, settled: {}, said: "X4", key: [] }, wiredIn: new Set(), wiredOut: new Set(["value"]), editors: new Map(), selected: false, foot: "on the board: el Raval" });
    expect(said()).toEqual(["on the board: el Raval", false]);
    shown.show({ node: dial, result: { state: "failed", inputs: {}, message: "there is no such place", key: [] }, wiredIn: new Set(), wiredOut: new Set(["value"]), editors: new Map(), selected: false, foot: "on the board: el Raval" });
    expect(said()).toEqual(["there is no such place", true]);
  });

  it("names at its foot the node that holds it back by the title it is handed, not by the name the text gives it", () => {
    const shown = view();
    shown.show({ node: { id: "b", kind: "bars", x: 0, y: 0, values: {} }, result: { state: "blocked", by: "spanned" }, wiredIn: new Set(["table"]), wiredOut: new Set(), editors: new Map(), selected: false, holder: "The day's span, added" });
    expect(shown.element.querySelector(".wb-foot")?.textContent).toBe("held back by The day's span, added");
    shown.show({ node: { id: "b", kind: "bars", x: 0, y: 0, values: {} }, result: { state: "blocked", by: "days", fetching: "/data/weather/WU.json" }, wiredIn: new Set(["table"]), wiredOut: new Set(), editors: new Map(), selected: false, holder: "Weather by day" });
    expect(shown.element.querySelector(".wb-foot")?.textContent).toBe("waits for Weather by day");
  });

  it("titles each pin with what the line along the top of the canvas says of it, but for what flows along it now", () => {
    const shown = view();
    shown.show({ node: { id: "b", kind: "bars", x: 0, y: 0, values: {} }, result: undefined, wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected: false });
    const faded = aKit.kinds.get("bars")?.inputs.find((pin) => pin.name === "faded");
    expect(shown.element.querySelector('.wb-pin[data-pin="faded"]')?.getAttribute("title")).toBe(workbenchSaid.pin({ name: "faint unless", type: aKit.types.get(faded!.type)!.label, side: "input", hint: faded!.hint! }));
    const nights = new NodeView(aKit, "n", { write: () => {}, promote: () => {}, rename: () => {}, peek: () => {}, takeOut: () => {} }, workbenchSaid);
    nights.show({ node: { id: "n", kind: "nights", x: 0, y: 0, values: {} }, result: undefined, wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected: false });
    expect(nights.element.querySelector('.wb-pin[data-side="output"]')?.getAttribute("title")).toBe(workbenchSaid.pin({ name: "table", type: "a table", side: "output" }));
    const trend = new NodeView(aKit, "t", { write: () => {}, promote: () => {}, rename: () => {}, peek: () => {}, takeOut: () => {} }, workbenchSaid);
    trend.show({ node: { id: "t", kind: "trend", x: 0, y: 0, values: {} }, result: undefined, wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected: false });
    expect(trend.element.querySelector('.wb-pin[data-pin="per-ten"]')?.getAttribute("title"), "by its label, not its name").toBe(workbenchSaid.pin({ name: "for each ten", type: aKit.types.get("number")!.label, side: "output" }));
  });

  it("says its kind beside a title of its own, so a node called Station is seen to be a dial, and stands as wide as its kind", () => {
    const shown = new NodeView(aKit, "where", { write: () => {}, promote: () => {}, rename: () => {}, peek: () => {}, takeOut: () => {} }, workbenchSaid);
    shown.show({ node: { id: "where", kind: "dial", x: 0, y: 0, title: "Station", values: { value: "WU" } }, result: undefined, wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected: false });
    expect([shown.element.querySelector(".wb-title")?.textContent, shown.element.querySelector(".wb-kind")?.textContent]).toEqual(["Station", "Dial"]);
    expect(shown.element.style.width).toBe("176px");
    shown.show({ node: { id: "where", kind: "dial", x: 0, y: 0, values: { value: "WU" } }, result: undefined, wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected: false });
    expect(shown.element.querySelector(".wb-kind")?.textContent).toBe("");
  });

  it("shows no control for an input a wire feeds, and fills its pin", () => {
    const shown = view();
    shown.show({ node: { id: "b", kind: "bars", x: 0, y: 0, values: {} }, result: undefined, wiredIn: new Set(["table"]), wiredOut: new Set(), editors: new Map(), selected: false });
    const table = shown.element.querySelector('.wb-pin[data-pin="table"]');
    expect(table?.classList.contains("open")).toBe(false);
    expect(table?.closest(".wb-row")?.querySelector("select, input")).toBeNull();
  });

  it("offers, in a column's list, the column the node chose itself", () => {
    const shown = view();
    shown.show({ node: { id: "b", kind: "bars", x: 0, y: 0, values: {} }, result: { state: "done", inputs: {}, outputs: {}, settled: { x: "year" }, said: "", key: [] }, wiredIn: new Set(["table"]), wiredOut: new Set(), editors: new Map([["x", columns]]), selected: false });
    const select = shown.element.querySelector('select[aria-label="x"]') as HTMLSelectElement;
    expect(select.options[0]?.textContent).toBe("auto: year");
    select.value = "nights";
    select.dispatchEvent(new Event("change"));
    expect(written.splice(0)).toEqual([["b", "x", "nights", true]]);
  });

  it("keeps showing what a list starts with, however often it is drawn again", () => {
    const shown = new NodeView(aKit, "c", { write: () => {}, promote: () => {}, rename: () => {}, peek: () => {}, takeOut: () => {} }, workbenchSaid);
    const of = { kind: "choice" as const, choices: [{ value: "values", label: "the values" }, { value: "ranks", label: "the ranks" }] };
    const draw = () => shown.show({ node: { id: "c", kind: "correlation", x: 0, y: 0, values: {} }, result: undefined, wiredIn: new Set(["table"]), wiredOut: new Set(), editors: new Map([["of", of]]), selected: false });
    draw();
    draw();
    expect((shown.element.querySelector('select[aria-label="of"]') as HTMLSelectElement).value).toBe("values");
  });

  it("never builds again a field a hand is typing in, though where its numbers run changed, but shows it what the input holds now: what Undo put back", () => {
    const shown = new NodeView(aKit, "n", { write: () => {}, promote: () => {}, rename: () => {}, peek: () => {}, takeOut: () => {} }, workbenchSaid);
    const draw = (values: Record<string, Literal>, max: number) => shown.show({ node: { id: "n", kind: "nights", x: 0, y: 0, values }, result: undefined, wiredIn: new Set(), wiredOut: new Set(), editors: new Map([["from", { kind: "number" as const, min: 1990, max }]]), selected: false });
    draw({ from: 2015 }, 2030);
    document.body.append(shown.element);
    const field = shown.element.querySelector<HTMLInputElement>('input[aria-label="from"]')!;
    field.focus();
    draw({}, 2025);
    expect([shown.element.querySelector('input[aria-label="from"]'), field.value, document.activeElement]).toEqual([field, "", field]);
    shown.element.remove();
  });

  it("builds again a list the keyboard is in once Undo writes its input another way, and leaves the keyboard in it, showing what the input holds: a list of years shown yes would show nothing", () => {
    const shown = new NodeView(aKit, "c", { write: () => {}, promote: () => {}, rename: () => {}, peek: () => {}, takeOut: () => {} }, workbenchSaid);
    const draw = (of: string, choices: readonly string[]) =>
      shown.show({ node: { id: "c", kind: "correlation", x: 0, y: 0, values: { of } }, result: undefined, wiredIn: new Set(["table"]), wiredOut: new Set(), editors: new Map([["of", { kind: "choice" as const, choices: choices.map((value) => ({ value, label: value })) }]]), selected: false });
    draw("2015", ["2007", "2015", "2025"]);
    document.body.append(shown.element);
    shown.element.querySelector<HTMLSelectElement>('select[aria-label="of"]')?.focus();
    draw("yes", ["yes", "no"]);
    const list = shown.element.querySelector<HTMLSelectElement>('select[aria-label="of"]')!;
    expect([list.value, list.selectedIndex, document.activeElement]).toEqual(["yes", 0, list]);
    shown.element.remove();
  });

  it("puts an input on the board, and is renamed in place", () => {
    const shown = new NodeView(aKit, "n", { write: () => {}, promote: (_node, pin) => promoted.push(pin), rename: (_node, title) => renamed.push(title), peek: () => {}, takeOut: () => {} }, workbenchSaid);
    shown.show({ node: { id: "n", kind: "nights", x: 0, y: 0, values: {} }, result: undefined, wiredIn: new Set(), wiredOut: new Set(), editors: new Map([["from", { kind: "number" as const }]]), selected: false });
    (shown.element.querySelector(".wb-promote") as HTMLButtonElement).click();
    expect(promoted.splice(0)).toEqual(["from"]);
    const title = shown.element.querySelector(".wb-title") as HTMLElement;
    (shown.element.querySelector(".wb-rename") as HTMLButtonElement).click();
    expect(title.getAttribute("contenteditable")).toBe("true");
    title.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    title.dispatchEvent(new MouseEvent("dblclick"));
    title.textContent = "Nights at home";
    title.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(renamed.splice(0)).toEqual(["Nights at home"]);
  });

  /** The review of the captions found ◉ beside one putting on the board a box of words called caption, a dial that no one turns. */
  it("offers to put on the board no words of a reader's own: neither a picture's caption, nor a note's words", () => {
    const shown = view();
    const editors = new Map<string, Resolved>([["x", columns], ["caption", { kind: "text" }]]);
    shown.show({ node: { id: "b", kind: "bars", x: 0, y: 0, values: {} }, result: undefined, wiredIn: new Set(["table"]), wiredOut: new Set(), editors, selected: false });
    const promotes = (pin: string) => shown.element.querySelector(`.wb-pin[data-pin="${pin}"]`)?.closest(".wb-row")?.querySelector(".wb-promote") ?? null;
    expect([promotes("x"), promotes("caption")].map((button) => button !== null), "beside its column, and not beside its caption").toEqual([true, false]);
    const note = new NodeView(aKit, "note", { write: () => {}, promote: () => {}, rename: () => {}, peek: () => {}, takeOut: () => {} }, workbenchSaid);
    note.show({ node: { id: "note", kind: "note", x: 0, y: 0, values: { text: "Turn the station." } }, result: undefined, wiredIn: new Set(), wiredOut: new Set(), editors: new Map([["text", { kind: "text" as const, lines: 4 }]]), selected: false });
    expect(note.element.querySelector(".wb-promote")).toBeNull();
  });

  it("is not renamed by spaces typed round its name, which the name drops: nothing anyone sees changes, and Undo would have a step to take back that no one could name", () => {
    const shown = new NodeView(aKit, "n", { write: () => {}, promote: () => {}, rename: (_node, title) => renamed.push(title), peek: () => {}, takeOut: () => {} }, workbenchSaid);
    shown.show({ node: { id: "n", kind: "nights", x: 0, y: 0, values: {} }, result: undefined, wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected: false });
    const title = shown.element.querySelector(".wb-title") as HTMLElement;
    const renaming = (typed: string) => {
      title.dispatchEvent(new MouseEvent("dblclick"));
      title.textContent = typed;
      title.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      return [renamed.splice(0), title.textContent];
    };
    expect(renaming("Nights ")).toEqual([[], "Nights"]);
    expect(renaming(" Hot nights ")[0], "another name, without the spaces").toEqual(["Hot nights"]);
  });

  it("is renamed from the keyboard with its name chosen whole, so what is typed takes its place, and gives the keyboard back to its pen on Enter or Escape", () => {
    const shown = new NodeView(aKit, "n", { write: () => {}, promote: () => {}, rename: (_node, title) => renamed.push(title), peek: () => {}, takeOut: () => {} }, workbenchSaid);
    document.body.replaceChildren(shown.element);
    shown.show({ node: { id: "n", kind: "nights", x: 0, y: 0, values: {} }, result: undefined, wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected: false });
    const pen = shown.element.querySelector(".wb-rename") as HTMLButtonElement;
    const title = shown.element.querySelector(".wb-title") as HTMLElement;
    const name = title.textContent;
    for (const key of ["Escape", "Enter"]) {
      pen.focus();
      pen.click();
      expect(document.activeElement, "while it is written").toBe(title);
      expect(document.getSelection()?.toString(), "chosen whole").toBe(name);
      title.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      expect(document.activeElement, `after ${key}`).toBe(pen);
    }
    document.body.replaceChildren();
  });

  /** What the readers who tried the blueprints could not see of a filter they had added: it kept its rows where no one looked. */
  it("is drawn dashed where it is on the way to no answer of the board, and says so at its foot before what it made, but for what is wrong with it", () => {
    const shown = view();
    const keep = { id: "b", kind: "keep", x: 0, y: 0, values: {} };
    const told = { node: keep, result: { state: "done" as const, inputs: {}, outputs: {}, settled: {}, said: "11 of 19 rows", key: [] }, wiredIn: new Set(["table"]), wiredOut: new Set<string>(), editors: new Map(), selected: false };
    const drawn = () => [shown.element.className, shown.element.querySelector(".wb-foot")?.textContent];
    shown.show({ ...told, changesNoAnswer: true });
    expect(drawn()).toEqual(["wb-node wb-role-step no-answer", "changes no answer · 11 of 19 rows"]);
    shown.show(told);
    expect(drawn(), "once it is on the way to one").toEqual(["wb-node wb-role-step", "11 of 19 rows"]);
    shown.show({ ...told, result: { state: "missing", pins: ["table"] }, changesNoAnswer: true });
    expect(drawn()).toEqual(["wb-node wb-role-step trouble no-answer", "choose where it reads its table from"]);
    const dial = { id: "b", kind: "dial", x: 0, y: 0, values: { value: 3 } };
    shown.show({ ...told, node: dial, result: { state: "done", inputs: {}, outputs: { value: 3 }, settled: {}, said: "3", key: [] }, foot: "on the board: 3", changesNoAnswer: true });
    expect(drawn(), "a dial that turns nothing still says what it is set to, as the board does").toEqual(["wb-node wb-role-dial no-answer", "on the board: 3"]);
  });

  /** What the last edit changed, marked where it stands as on the board: still, and the same for a reader who asked for less motion. */
  it("is marked while the last edit is one that changed its answer, and not once the next is not", () => {
    const shown = view();
    const keep = { id: "b", kind: "keep", x: 0, y: 0, values: {} };
    const told = { node: keep, result: { state: "done" as const, inputs: {}, outputs: {}, settled: {}, said: "11 of 19 rows", key: [] }, wiredIn: new Set(["table"]), wiredOut: new Set<string>(), editors: new Map(), selected: true };
    shown.show({ ...told, changed: true });
    expect(shown.element.className).toBe("wb-node wb-role-step selected changed");
    shown.show(told);
    expect(shown.element.className).toBe("wb-node wb-role-step selected");
  });

  it("says a kind there is none of", () => {
    const shown = view();
    shown.show({ node: { id: "b", kind: "teleport", x: 0, y: 0, values: {} }, result: { state: "unknown" }, wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected: false });
    expect(shown.element.querySelector(".wb-title")?.textContent).toBe("teleport");
    expect(shown.element.querySelector(".wb-foot")?.textContent).toBe("there is no kind of node called teleport");
  });

  /**
   * A phone has no Delete key, and the canvas had no other way to take a
   * node out: a finger takes the node chosen out by a button of its own. A
   * node chosen with others has none, Delete taking them all at once.
   */
  it("offers a button that takes it out, named by its title, while it is chosen alone, and only then", () => {
    const taken: string[] = [];
    const shown = new NodeView(aKit, "n", { write: () => {}, promote: () => {}, rename: () => {}, peek: () => {}, takeOut: (node) => taken.push(node) }, workbenchSaid);
    const shownAs = (selected: boolean, alone: boolean) => {
      shown.show({ node: { id: "n", kind: "nights", x: 0, y: 0, values: {} }, result: undefined, wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected, alone });
      const button = shown.element.querySelector<HTMLButtonElement>("button.wb-take-out");
      return button && !button.hidden ? [button.textContent, button.getAttribute("aria-label")] : null;
    };
    expect(shownAs(false, false), "not chosen").toBeNull();
    expect(shownAs(true, false), "chosen with others").toBeNull();
    expect(shownAs(true, true), "chosen alone").toEqual(["Take out", "Take out Nights"]);
    // Told only that it is chosen, it offers nothing that would take it out alone of others chosen with it.
    shown.show({ node: { id: "n", kind: "nights", x: 0, y: 0, values: {} }, result: undefined, wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected: true });
    expect(shown.element.querySelector<HTMLButtonElement>("button.wb-take-out")?.hidden, "told nothing of the others").toBe(true);
    shownAs(true, true);
    shown.element.querySelector<HTMLButtonElement>("button.wb-take-out")!.click();
    expect(taken).toEqual(["n"]);
  });

  it("asks to look at what an output gives when its name is pressed", () => {
    const looked: string[] = [];
    const shown = new NodeView(aKit, "n", { write: () => {}, promote: () => {}, rename: () => {}, peek: (node, pin) => looked.push(`${node}.${pin}`), takeOut: () => {} }, workbenchSaid);
    shown.show({ node: { id: "n", kind: "nights", x: 0, y: 0, values: {} }, result: undefined, wiredIn: new Set(), wiredOut: new Set(), editors: new Map(), selected: false });
    (shown.element.querySelector(".wb-peek") as HTMLButtonElement).click();
    expect(looked).toEqual(["n.table"]);
  });
});
