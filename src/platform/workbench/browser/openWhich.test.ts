// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { openWhich } from "./openWhich";

const Pointer = (window.PointerEvent ?? MouseEvent) as typeof MouseEvent;

/** A host on the page, the keyboard on a button of its own, and the question asked over it, with what it was told. */
function asked() {
  const host = document.createElement("div");
  const before = document.createElement("button");
  host.append(before);
  document.body.append(host);
  before.focus();
  const heard: string[] = [];
  const close = openWhich(
    host,
    { left: 30, top: 40 },
    "Which input of Join should read Nights?",
    [{ label: "left", said: "in place of Hours" }, { label: "right" }],
    (at) => heard.push(`chose ${at}`),
    () => heard.push("closed"),
  );
  const which = host.querySelector<HTMLElement>(".wb-which")!;
  const buttons = [...which.querySelectorAll<HTMLButtonElement>("button")];
  return { host, before, heard, close, which, buttons };
}

afterEach(() => document.body.replaceChildren());

describe("which input, asked at the box pressed", () => {
  it("asks where it is told, a button for each input by its name, and what it would read in place of, with the keyboard on the first, put there without moving the page or the canvas to it", () => {
    const focused = vi.spyOn(HTMLElement.prototype, "focus");
    const { which, buttons } = asked();
    expect(focused.mock.calls[focused.mock.contexts.indexOf(buttons[0])], "the keyboard put on the first").toEqual([{ preventScroll: true }]);
    focused.mockRestore();
    expect([which.getAttribute("role"), which.getAttribute("aria-label"), which.style.left, which.style.top]).toEqual(["dialog", "Which input of Join should read Nights?", "30px", "40px"]);
    expect(which.querySelector("p")?.textContent).toBe("Which input of Join should read Nights?");
    expect(buttons.map((button) => [button.querySelector("strong")?.textContent, button.querySelector("span")?.textContent ?? null])).toEqual([
      ["left", "in place of Hours"],
      ["right", null],
    ]);
    expect(document.activeElement).toBe(buttons[0]);
  });

  it("is answered by the button pressed, put away first, the keyboard given back to where it was", () => {
    const { host, before, heard, buttons } = asked();
    buttons[1]!.click();
    expect(heard).toEqual(["closed", "chose 1"]);
    expect(host.querySelector(".wb-which")).toBeNull();
    expect(document.activeElement).toBe(before);
  });

  it("moves with the arrows, and is put away unanswered by Escape, which reaches nothing under it, or by a press anywhere else", () => {
    const first = asked();
    const under: string[] = [];
    first.host.addEventListener("keydown", (event) => under.push(event.key));
    first.buttons[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(first.buttons[1]);
    first.buttons[1]!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    expect(document.activeElement, "past the last").toBe(first.buttons[1]);
    first.buttons[1]!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(first.buttons[0]);
    first.buttons[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
    expect(document.activeElement, "past the first").toBe(first.buttons[0]);
    first.buttons[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect([first.heard, under, first.host.querySelector(".wb-which")]).toEqual([["closed"], [], null]);
    document.body.replaceChildren();

    const second = asked();
    second.which.querySelector("p")!.dispatchEvent(new Pointer("pointerdown", { bubbles: true }));
    expect(second.heard, "a press on the question itself").toEqual([]);
    document.body.dispatchEvent(new Pointer("pointerdown", { bubbles: true }));
    expect([second.heard, second.host.querySelector(".wb-which")]).toEqual([["closed"], null]);
    second.close();
    document.body.dispatchEvent(new Pointer("pointerdown", { bubbles: true }));
    expect(second.heard, "put away once only").toEqual(["closed"]);
    document.body.replaceChildren();

    const third = asked();
    const keeping = document.body.appendChild(document.createElement("button"));
    keeping.addEventListener("pointerdown", (event) => event.stopPropagation());
    keeping.dispatchEvent(new Pointer("pointerdown", { bubbles: true }));
    expect([third.heard, third.host.querySelector(".wb-which")], "a press on something that keeps its presses to itself").toEqual([["closed"], null]);
  });
});
