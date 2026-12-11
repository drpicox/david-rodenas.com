// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import type { Literal } from "../../../platform/blueprint/NodeKind";
import type { Resolved } from "../../../platform/blueprint/resolvedEditor";
import { NodeView } from "../../../platform/workbench/browser/NodeView";
import { OpenBlueprint } from "../../../platform/workbench/OpenBlueprint";
import { workbenchSaid } from "../../../platform/workbench/workbenchSaid";
import { QueryView } from "./QueryView";

/** How a view is shown a node: its values, how each input is written, and, of a kind other than the made-up source, what it settled on when it ran. */
type Shows = (values: Record<string, Literal>, editors: ReadonlyMap<string, Resolved>, ran?: { readonly kind: string; readonly settled: Record<string, Literal> }) => void;
const resultOf = (ran: Parameters<Shows>[2]) => (ran ? { state: "done" as const, inputs: {}, outputs: {}, settled: ran.settled, said: "", key: [] } : undefined);
const VIEWS: Readonly<Record<string, () => { element: HTMLElement; shows: Shows }>> = {
  "a node of the canvas": () => {
    const view = new NodeView(aKit, "n", { write: () => {}, promote: () => {}, rename: () => {}, peek: () => {}, takeOut: () => {} }, workbenchSaid);
    return { element: view.element, shows: (values, editors, ran) => view.show({ node: { id: "n", kind: ran?.kind ?? "nights", x: 0, y: 0, values }, result: resultOf(ran), wiredIn: new Set(), wiredOut: new Set(), editors, selected: false }) };
  },
  "the module asked, at the display": () => {
    const view = new QueryView(aKit, { write: () => {}, promote: () => {}, go: () => {}, follow: () => {}, remove: () => {}, feed: () => {}, cut: () => {}, readFrom: () => {} });
    return { element: view.element, shows: (values, editors, ran) => view.show({ node: { id: "n", kind: ran?.kind ?? "nights", x: 0, y: 0, values }, result: resultOf(ran), from: new Map(), editors, sources: () => [], next: [] }) };
  },
};
const list = (...values: string[]): Resolved => ({ kind: "choice", choices: values.map((value) => ({ value, label: value })) });
const FROM: Resolved = { kind: "number", min: 1990, max: 2030, step: 1 };

afterEach(() => document.body.replaceChildren());

/**
 * An input written by hand stands in a node on the canvas and in the module
 * the display is asked about, each drawn apart, by views of two boxes that
 * changed together to show the keyboard what Undo put back. Both draw it as
 * one row does (`InputRow`), and what a reader counts on of it is held of
 * both here, where breaking it at either fails.
 */
describe("an input written by hand, on either bench", () => {
  for (const [name, made] of Object.entries(VIEWS))
    it(`${name} builds again a list the keyboard is in once Undo writes its input another way, and leaves the keyboard in it, showing what the input holds`, () => {
      const { element, shows } = made();
      document.body.append(element);
      shows({ place: "X4" }, new Map([["from", FROM], ["place", list("WU", "X4")]]));
      element.querySelector<HTMLSelectElement>('select[aria-label="place"]')?.focus();
      shows({ place: "B1" }, new Map([["from", FROM], ["place", list("B1", "G1")]]));
      const place = element.querySelector<HTMLSelectElement>('select[aria-label="place"]')!;
      expect([place.value, place.selectedIndex, document.activeElement]).toEqual(["B1", 0, place]);
    });

  for (const [name, made] of Object.entries(VIEWS))
    it(`${name} keeps a field a hand is typing in, though where its numbers run changed, showing what the input holds`, () => {
      const { element, shows } = made();
      document.body.append(element);
      shows({ from: 2015 }, new Map([["from", FROM]]));
      const field = element.querySelector<HTMLInputElement>('input[aria-label="from"]')!;
      field.focus();
      shows({ from: 2010 }, new Map([["from", { ...FROM, max: 2025 }]]));
      expect([element.querySelector('input[aria-label="from"]'), field.value, document.activeElement]).toEqual([field, "2010", field]);
    });

  for (const [name, made] of Object.entries(VIEWS))
    it(`${name} offers, in the list of an input the node may choose for itself, what it chose`, () => {
      const { element, shows } = made();
      shows({}, new Map([["x", list("year", "nights")]]), { kind: "bars", settled: { x: "year" } });
      expect([...element.querySelectorAll<HTMLOptionElement>('select[aria-label="x"] option')].map((option) => option.textContent)).toEqual(["auto: year", "year", "nights"]);
    });

  for (const [name, made] of Object.entries(VIEWS))
    it(`${name} offers no field to write a table in, which no hand writes, as the blueprint open gives no way to, beside a control for each input a hand does write: words written there were never read`, () => {
      const { element, shows } = made();
      const open = new OpenBlueprint(
        { kit: aKit, files: { read: () => "", listen: () => () => {} }, examples: [{ title: "", slug: "", about: "", text: "bars" }], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} },
        () => {},
        { positions: false },
      );
      const values = { table: "a year a row" };
      shows(values, open.editorsOf({ id: "n", kind: "bars", x: 0, y: 0, values }), { kind: "bars", settled: { x: "year" } });
      expect(["table", "x", "height", "faint unless"].map((label) => element.querySelector(`[aria-label="${label}"]`)?.tagName ?? null)).toEqual([null, "SELECT", "SELECT", "SELECT"]);
    });

  for (const [name, made] of Object.entries(VIEWS))
    it(`${name} offers to put on the board the inputs a dial can stand for, beside their controls`, () => {
      const { element, shows } = made();
      shows({}, new Map([["from", FROM], ["place", list("WU", "X4")]]));
      expect([...element.querySelectorAll("button[aria-label^='Put ']")].map((button) => button.getAttribute("aria-label"))).toEqual(["Put from on the board as a dial", "Put place on the board as a dial"]);
    });
});
