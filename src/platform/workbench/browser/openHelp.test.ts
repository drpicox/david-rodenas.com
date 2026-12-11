// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { workbenchSaid } from "../said/workbenchSaid";
import { openHelp } from "./openHelp";

const HELP = { label: "How to use it", lines: workbenchSaid.help };
const key = (target: Element, name: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));

afterEach(() => document.body.replaceChildren());

describe("how to use a bench, said where the hands are", () => {
  it("says what each hand does, first what helps most, and closes by its ✕, saying so", () => {
    const host = document.createElement("div");
    let closed = 0;
    openHelp(host, HELP, () => (closed += 1));
    const lines = [...host.querySelectorAll(".wb-help li strong")].map((keys) => keys.textContent);
    expect(lines.slice(0, 3)).toEqual(["Turn a dial on the board", "How is this worked out?", "Choose a node"]);
    expect(host.querySelector(".wb-help")?.getAttribute("aria-label")).toBe("How to use it");
    (host.querySelector(".wb-help-close") as HTMLButtonElement).click();
    expect([host.querySelector(".wb-help"), closed]).toEqual([null, 1]);
  });

  it("closes on Escape pressed in it, as every panel over a bench does, the bench under it hearing nothing of it", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const heard: string[] = [];
    host.addEventListener("keydown", (event) => heard.push(event.key));
    openHelp(host, HELP);
    const close = host.querySelector<HTMLButtonElement>(".wb-help-close")!;
    close.focus();
    key(close, "Escape");
    expect([host.querySelector(".wb-help"), heard]).toEqual([null, []]);
  });

  /** What the study of the blueprints found: the help stayed open over the board and its dials through two of Anna's tasks, at her presses elsewhere and at Escape pressed with the keyboard off the bench, until she found its ✕. */
  it("closes at a press anywhere else, and at an Escape nothing else answered, wherever the keyboard is, as anything opened over a page does, saying so", () => {
    const host = document.createElement("div");
    document.body.append(host);
    let closed = 0;
    openHelp(host, HELP, () => (closed += 1));
    host.querySelector(".wb-help li")?.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect([host.querySelector(".wb-help") !== null, closed], "a press on it").toEqual([true, 0]);
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect([host.querySelector(".wb-help"), closed], "a press elsewhere").toEqual([null, 1]);
    openHelp(host, HELP, () => (closed += 1));
    key(document.body, "Escape");
    expect([host.querySelector(".wb-help"), closed], "Escape on the page").toEqual([null, 2]);
    key(document.body, "Escape");
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(closed, "nothing heard once closed").toBe(2);
  });

  /** What the review of the help in its new order found: the keys, some thousands of pixels down a help that scrolls, were under a name no screen reader could go to. */
  it("says the keys last, under their name, a heading a screen reader goes to, apart from what the hands do; and nothing of keys where a bench gives none", () => {
    const host = document.createElement("div");
    openHelp(host, { ...HELP, keys: workbenchSaid.keys });
    const parts = [...(host.querySelector(".wb-help")?.children ?? [])].map((part) => `${part.tagName.toLowerCase()}${part.className ? `.${part.className}` : ""}`);
    expect(parts).toEqual(["button.wb-help-close", "ul", "h3.wb-help-keys", "ul"]);
    expect([host.querySelector(".wb-help-keys")?.textContent, host.querySelector(".wb-help-keys + ul li strong")?.textContent]).toEqual(["Keys", "The space bar, or A,"]);
    const none = document.createElement("div");
    openHelp(none, HELP);
    expect(none.querySelector(".wb-help-keys")).toBeNull();
  });

  it("says another bench's own lines, in its own look", () => {
    const host = document.createElement("div");
    openHelp(host, { label: "How this display is worked", lines: [["Press a module", "to ask what it does."]], className: "lc-help" });
    expect([host.querySelector(".lc-help")?.getAttribute("aria-label"), host.querySelector(".lc-help li")?.textContent]).toEqual(["How this display is worked", "Press a module to ask what it does."]);
  });
});
