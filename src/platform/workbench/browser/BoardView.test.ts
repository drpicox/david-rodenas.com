// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import type { Dial } from "../../blueprint/dialsOf";
import type { Literal } from "../../blueprint/NodeKind";
import { workbenchSaid } from "../workbenchSaid";
import { BoardView } from "./BoardView";

const turned: [string, Literal, boolean][] = [];
const found: string[] = [];
const pointed: (string | null)[] = [];
const renamed: [string, string][] = [];
const board = () => new BoardView({ turn: (node, value, done) => turned.push([node, value, done]), find: (node) => found.push(node), point: (node) => pointed.push(node), rename: (node, title) => renamed.push([node, title]) });
const station: Dial = { node: "where", label: "Station", value: "WU", editor: { kind: "choice", choices: [{ value: "WU", label: "Badalona" }, { value: "X4", label: "el Raval" }] }, said: "Badalona", targets: [] };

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

  it("shows every picture under its node's title, which finds the node", () => {
    const view = board();
    view.show([], [{ node: "b", title: "Nights a year", painting: { html: "<svg><rect data-key=\"bar:1\" height=\"3\"></rect></svg>", caption: "nights by year", credits: ["Meteocat."] } }]);
    expect(view.element.querySelector(".bp-caption")?.textContent).toBe("nights by year");
    expect(view.element.querySelector(".bp-credits")?.textContent).toBe("Source: Meteocat.");
    (view.element.querySelector("button.wb-find") as HTMLButtonElement).click();
    expect(found.splice(0)).toEqual(["b"]);
  });

  it("lights the node a dial or a picture comes from, while it is pointed at", () => {
    const view = board();
    view.show([station], [{ node: "b", title: "Bars", painting: { html: "<svg></svg>" } }]);
    view.element.querySelector(".wb-dial")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    view.element.querySelector(".bp-card svg")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    view.element.dispatchEvent(new Event("pointerleave"));
    expect(pointed.splice(0)).toEqual(["where", "b", null]);
  });

  it("draws a picture again in place, so what grows is seen growing", () => {
    const view = board();
    view.show([], [{ node: "b", title: "Bars", painting: { html: '<svg><rect data-key="bar:1" height="3"></rect></svg>' } }]);
    const bar = view.element.querySelector("rect");
    view.show([], [{ node: "b", title: "Bars", painting: { html: '<svg><rect data-key="bar:1" height="9"></rect></svg>' } }]);
    expect(view.element.querySelector("rect")).toBe(bar);
    expect(bar?.getAttribute("height")).toBe("9");
  });

  it("says why a picture is not there, and how to get one when there are none", () => {
    const view = board();
    view.show([], []);
    expect((view.element.querySelector(".wb-empty") as HTMLElement).hidden).toBe(false);
    view.show([], [{ node: "b", title: "Bars", problem: "height: the table has no column rain" }]);
    expect(view.element.querySelector(".bp-problem")?.textContent).toBe("height: the table has no column rain");
    expect((view.element.querySelector(".wb-empty") as HTMLElement).hidden).toBe(true);
    view.show([], [{ node: "l", title: "Lines", missing: ["table"] }]);
    expect(view.element.querySelector(".bp-problem")?.textContent).toBe("Wire a table into it.");
  });

  it("says what it is, how to get a picture and what a picture lacks in the words it is told, and the pictures it is told of", () => {
    const view = new BoardView({ turn: () => {}, find: () => {}, point: () => {}, rename: () => {} }, { ...workbenchSaid, board: { ...workbenchSaid.board, label: "The answers", empty: (pictures) => `Paint ${pictures.join(" or ")}.`, lacks: (pins) => `Connect a ${pins.join("")}.` } }, ["Bar chart", "Line chart"]);
    view.show([], []);
    expect(view.element.getAttribute("aria-label")).toBe("The answers");
    expect(view.element.querySelector(".wb-empty")?.textContent).toBe("Paint Bar chart or Line chart.");
    view.show([], [{ node: "l", title: "Lines", missing: ["table"] }]);
    expect(view.element.querySelector(".bp-problem")?.textContent).toBe("Connect a table.");
  });
});
