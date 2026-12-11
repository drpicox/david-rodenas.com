// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Card } from "../cardsOf";
import { AnswersStrip } from "./AnswersStrip";

/** Where a browser says the board is, told to whoever watches it; and whether it is watched still. */
const seen = { tell: (_inView: boolean) => {}, watched: false };
class Watching {
  constructor(private readonly told: (entries: { isIntersecting: boolean }[]) => void) {}
  observe() {
    seen.watched = true;
    seen.tell = (inView) => this.told([{ isIntersecting: inView }]);
  }
  disconnect() {
    seen.watched = false;
  }
}

const DECADE: Card = { node: "readout", title: "Each decade", painting: { html: "", figure: { said: "+16.53", unit: "days a decade" } } };
const BARS: Card = { node: "bars", title: "Days a year", painting: { html: "<svg></svg>" } };

afterEach(() => vi.unstubAllGlobals());

describe("the figures of the board, stuck to the top while the board is out of view", () => {
  it("stays away while the board is in view, and once it is out of view shows each figure by its title, as its picture says it, and what it was where the last edit changed it", () => {
    vi.stubGlobal("IntersectionObserver", Watching);
    const strip = new AnswersStrip(document.createElement("aside"));
    strip.show([BARS, DECADE], new Map([["readout", "+5.65"]]));
    seen.tell(true);
    expect(strip.element.hidden).toBe(true);
    seen.tell(false);
    expect([strip.element.hidden, strip.element.textContent]).toEqual([false, "Each decade +16.53 days a decade was +5.65"]);
    expect(strip.element.getAttribute("aria-hidden"), "a copy of what the board says, which is read there").toBe("true");
    seen.tell(true);
    expect(strip.element.hidden).toBe(true);
  });

  it("stays away where the board shows no figure, and where a browser cannot say where the board is", () => {
    vi.stubGlobal("IntersectionObserver", Watching);
    const strip = new AnswersStrip(document.createElement("aside"));
    strip.show([BARS]);
    seen.tell(false);
    expect(strip.element.hidden).toBe(true);
    vi.stubGlobal("IntersectionObserver", undefined);
    const blind = new AnswersStrip(document.createElement("aside"));
    blind.show([DECADE]);
    expect(blind.element.hidden).toBe(true);
  });

  it("watches the board no more once it is stopped", () => {
    vi.stubGlobal("IntersectionObserver", Watching);
    const strip = new AnswersStrip(document.createElement("aside"));
    expect(seen.watched).toBe(true);
    strip.stop();
    expect(seen.watched).toBe(false);
  });
});
