// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { type MenuHands, type MenuSaid, StepMenu } from "./StepMenu";

const SAID: MenuSaid = {
  label: "Step 4, A year a row",
  rename: "Rename…",
  name: "A name for step 4",
  renamed: "Rename",
  cancel: "Cancel",
  close: "Close this menu",
  takeOut: ["Take it out", "Take step 4 out: what read it reads what it was handed"],
  rows: "See its rows",
};

/** A step's menu opened under a button that had the keyboard: what each hand did, in order. */
function opened(said: MenuSaid = SAID): { menu: StepMenu; opener: HTMLButtonElement; did: unknown[] } {
  const did: unknown[] = [];
  const hands: MenuHands = { rename: (title) => did.push(["rename", title]), takeOut: () => did.push("take out"), rows: () => did.push("rows"), closed: () => did.push("closed") };
  const opener = document.createElement("button");
  const host = document.createElement("div");
  document.body.append(opener, host);
  opener.focus();
  return { menu: new StepMenu(host, "A year a row", hands, said), opener, did };
}
const press = (selector: string) => document.querySelector<HTMLButtonElement>(selector)?.click();
const words = () => [...document.querySelectorAll(".st-menu-actions button")].map((button) => button.textContent);

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe("what else can be done with a step", () => {
  it("is offered under it, named after it, the keyboard on the first thing, the page left where it stood: renaming it, taking it out, seeing its rows, or closing the menu", () => {
    const focused = vi.spyOn(HTMLElement.prototype, "focus");
    opened();
    expect(focused.mock.calls.at(-1)).toEqual([{ preventScroll: true }]);
    expect(document.querySelector(".st-menu")?.getAttribute("aria-label")).toBe("Step 4, A year a row");
    expect(words()).toEqual(["Rename…", "Take it out", "See its rows", "✕"]);
    expect(document.activeElement?.textContent).toBe("Rename…");
    expect(document.querySelector(".st-menu-out")?.getAttribute("title")).toBe("Take step 4 out: what read it reads what it was handed");
  });

  it("offers no rows to see of a step that gives none", () => {
    const { rows: _none, ...said } = SAID;
    opened(said);
    expect(words()).toEqual(["Rename…", "Take it out", "✕"]);
  });

  it("tells what is pressed: taking it out, its rows, closing", () => {
    const { did } = opened();
    press(".st-menu-out");
    press(".st-menu-rows");
    press(".st-menu-close");
    expect(did).toEqual(["take out", "rows", "closed"]);
  });

  it("renames it in a field where the menu stood, holding the name it has, Enter keeping the one written; Cancel goes back to the menu; the page left where it stood", () => {
    const { did } = opened();
    const focused = vi.spyOn(HTMLElement.prototype, "focus");
    press(".st-menu-rename");
    const field = document.querySelector<HTMLInputElement>(".st-menu-name input");
    expect(document.activeElement).toBe(field);
    expect(focused.mock.calls.at(-1)).toEqual([{ preventScroll: true }]);
    expect(field?.value).toBe("A year a row");
    expect(document.querySelector<HTMLElement>(".st-menu-actions")?.hidden).toBe(true);
    if (field) field.value = "Each summer";
    document.querySelector("form.st-menu-name")?.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(did).toEqual([["rename", "Each summer"]]);
    press(".st-menu-cancel");
    expect(document.querySelector(".st-menu-name")).toBeNull();
    expect([document.querySelector<HTMLElement>(".st-menu-actions")?.hidden, document.activeElement?.textContent, focused.mock.calls.at(-1)]).toEqual([false, "Rename…", [{ preventScroll: true }]]);
  });

  it("gives the keyboard back to what opened it as it is taken away", () => {
    const { menu, opener } = opened();
    menu.close();
    expect(document.querySelector(".st-menu")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});
