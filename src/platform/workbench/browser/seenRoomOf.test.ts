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

  it("is nothing tall where none of it is seen", () => {
    vi.stubGlobal("innerHeight", 1000);
    const room = seenRoomOf(laidOut(1200, 493));
    expect(room.bottom - room.top).toBe(0);
  });
});
