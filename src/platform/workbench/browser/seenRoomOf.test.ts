// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { seenRoomOf } from "./seenRoomOf";

/** A canvas on a page, laid out where a window shows it, and what the browser finds at a point: what is put over it there, or else the canvas. */
function laidOut(top: number, height: number, over: readonly { readonly element: HTMLElement; readonly top: number; readonly bottom: number }[] = []) {
  const canvas = document.createElement("div");
  const node = document.createElement("div");
  canvas.append(node);
  document.body.replaceChildren(canvas, ...over.map((each) => each.element));
  vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(new DOMRect(20, top, 900, height));
  for (const each of over) vi.spyOn(each.element, "getBoundingClientRect").mockReturnValue(new DOMRect(0, each.top, 1400, each.bottom - each.top));
  document.elementFromPoint = (_, y) => over.find((each) => y >= each.top && y < each.bottom)?.element.firstElementChild ?? node;
  return canvas;
}
/** The canvas put in a box that scrolls it, and cuts off what it scrolls past, as the whole window's main part does, standing from `top` to `bottom` of the window: not right around it, but around the stage it stands in, which cuts nothing off. */
function scrolledIn(canvas: HTMLElement, top: number, bottom: number): HTMLElement {
  const box = document.createElement("div");
  box.style.overflowY = "auto";
  const stage = document.createElement("div");
  canvas.replaceWith(box);
  box.append(stage);
  stage.append(canvas);
  vi.spyOn(box, "getBoundingClientRect").mockReturnValue(new DOMRect(0, top, 390, bottom - top));
  return box;
}
/** Something put over the page, with words in it, as the site's prompt is. */
function aBox(): HTMLElement {
  const box = document.createElement("section");
  box.append(document.createElement("span"));
  return box;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "elementFromPoint");
});

describe("the part of an element a reader sees", () => {
  it("is all of it, inside the window with nothing over it", () => {
    vi.stubGlobal("innerHeight", 1000);
    expect(seenRoomOf(laidOut(100, 493))).toEqual({ top: 0, bottom: 493 });
  });

  it("ends at the window's foot, and starts at its top", () => {
    vi.stubGlobal("innerHeight", 1000);
    expect(seenRoomOf(laidOut(683, 493)), "below").toEqual({ top: 0, bottom: 317 });
    expect(seenRoomOf(laidOut(-200, 493)), "above").toEqual({ top: 200, bottom: 493 });
  });

  /** Pere's menu ran under the prompt, which the site holds at the foot of the window, over whatever is there. */
  it("ends where the site's prompt stands over it, and starts under a line held over its top", () => {
    vi.stubGlobal("innerHeight", 1000);
    const prompt = { element: aBox(), top: 920, bottom: 1000 };
    expect(seenRoomOf(laidOut(683, 493, [prompt])), "the prompt").toEqual({ top: 0, bottom: 920 - 683 });
    const line = { element: aBox(), top: 0, bottom: 30 };
    expect(seenRoomOf(laidOut(-200, 493, [line, prompt])), "a line held at the top").toEqual({ top: 230, bottom: 493 });
  });

  /**
   * On the whole window, the canvas scrolls in the bench's main part, which
   * holds the line at its own top: scrolled down to what could come next,
   * the canvas ran up under the bar, and a step put in there was hidden,
   * though the canvas's top was still inside the window.
   */
  it("starts where a box it scrolls in cuts it off, under a line held at that box's top, and ends at that box's foot", () => {
    vi.stubGlobal("innerHeight", 844);
    const line = { element: aBox(), top: 155, bottom: 202 };
    const canvas = laidOut(-10, 484, [line]);
    scrolledIn(canvas, 155, 800);
    expect(seenRoomOf(canvas), "scrolled down").toEqual({ top: 212, bottom: 484 });
    const below = laidOut(500, 484);
    scrolledIn(below, 155, 800);
    expect(seenRoomOf(below), "scrolled up").toEqual({ top: 0, bottom: 300 });
  });

  /** The whole window is a box held still on it: the page it stands on is scrolled under it, wherever it was, and whatever cuts the page off cuts nothing of it. */
  it("is cut by nothing a box held still on the window stands in", () => {
    vi.stubGlobal("innerHeight", 844);
    const line = { element: aBox(), top: 155, bottom: 202 };
    const canvas = laidOut(-10, 484, [line]);
    const main = scrolledIn(canvas, 155, 800);
    const whole = document.createElement("div");
    whole.style.position = "fixed";
    const page = document.createElement("article");
    page.style.overflowY = "hidden";
    main.replaceWith(page);
    page.append(whole);
    whole.append(main);
    vi.spyOn(page, "getBoundingClientRect").mockReturnValue(new DOMRect(0, -3326, 390, 1800));
    expect(seenRoomOf(canvas)).toEqual({ top: 212, bottom: 484 });
  });

  it("is nothing tall where none of it is seen", () => {
    vi.stubGlobal("innerHeight", 1000);
    const room = seenRoomOf(laidOut(1200, 493));
    expect(room.bottom - room.top).toBe(0);
  });
});
