// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { dismissible } from "./dismissible";

/** Every panel a test opened, stopped after it: one still listening would answer the next test's Escape. */
const listening: (() => void)[] = [];
afterEach(() => {
  for (const stop of listening.splice(0)) stop();
  document.body.replaceChildren();
});

/** A bench with a panel open over it, the button that opened it saying so, another button beside it, and a page around it. */
function opened(byAPress?: boolean) {
  const bench = document.createElement("div");
  bench.dataset["bench"] = "workbench";
  const own = document.createElement("button");
  own.setAttribute("aria-expanded", "true");
  const other = document.createElement("button");
  other.setAttribute("aria-expanded", "false");
  const panel = document.createElement("div");
  const inside = document.createElement("button");
  panel.append(inside);
  bench.append(own, other, panel);
  const page = document.createElement("p");
  document.body.append(page, bench);
  let away = 0;
  const stop = dismissible(panel, () => (away += 1), byAPress);
  listening.push(stop);
  return { bench, own, other, panel, inside, page, stop, away: () => away };
}

const press = (target: EventTarget) => target.dispatchEvent(new Event("pointerdown", { bubbles: true, cancelable: true }));
/** A key pressed: says whether it was left unanswered. */
const key = (target: EventTarget, init: KeyboardEventInit = {}) => target.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true, ...init }));

describe("a panel over a bench, put away as anything opened over a page is", () => {
  it("goes at a press anywhere else: on the page, on the bench, on another of its buttons", () => {
    const gone = (["page", "bench", "other"] as const).map((where) => {
      const at = opened();
      press(at[where]);
      at.stop();
      document.body.replaceChildren();
      return [where, at.away()];
    });
    expect(gone).toEqual([
      ["page", 1],
      ["bench", 1],
      ["other", 1],
    ]);
  });

  it("stays at a press on itself, and at one on the button of its bench that says it is open, which puts it away itself: heard here too, it would go as the press began and come back at its click", () => {
    const at = opened();
    for (const where of [at.inside, at.panel, at.own]) press(where);
    expect(at.away()).toBe(0);
  });

  it("goes at a press on the button of another bench, though that one says its own panel is open", () => {
    const at = opened();
    const another = document.createElement("div");
    another.dataset["bench"] = "lcars";
    const theirs = document.createElement("button");
    theirs.setAttribute("aria-expanded", "true");
    another.append(theirs);
    document.body.append(another);
    press(theirs);
    expect(at.away()).toBe(1);
  });

  it("goes at an Escape nothing else answered, wherever the keyboard is — on the page, in the site's prompt — and answers it, so that nothing else goes with it", () => {
    const at = opened();
    expect([key(at.page), at.away()]).toEqual([false, 1]);
  });

  it("stays at an Escape something else answered, at one that ends a word being composed, and at any other key", () => {
    const at = opened();
    at.page.addEventListener("keydown", (event) => event.preventDefault(), { once: true });
    key(at.page);
    key(at.page, { isComposing: true });
    expect([key(at.page, { key: "Enter" }), at.away()]).toEqual([true, 0]);
  });

  it("hears nothing once it is stopped, as it is when the panel closes whichever way", () => {
    const at = opened();
    at.stop();
    press(at.page);
    expect([key(at.page), at.away()]).toEqual([true, 0]);
  });

  it("answers nothing once it is off the page, taken away with what held it, as a bench is by a move to another page without a load: the Escape goes on to whatever else hears it", () => {
    const at = opened();
    at.bench.remove();
    press(at.page);
    expect([key(at.page), at.away()]).toEqual([true, 0]);
  });

  it("answers no Escape once it is off the page, though nothing was pressed since", () => {
    const at = opened();
    at.bench.remove();
    expect([key(at.page), at.away()]).toEqual([true, 0]);
    at.page.remove();
    press(document.body);
    expect(at.away()).toBe(0);
  });

  it("where it is written in, stays at a press elsewhere, which is a look at what it says, and goes at an Escape nothing else answered", () => {
    const at = opened(false);
    press(at.page);
    expect(at.away()).toBe(0);
    key(at.page);
    expect(at.away()).toBe(1);
  });

  it("in a page no bench is marked on, takes the button that says it is open beside it for its own", () => {
    const host = document.createElement("div");
    const own = document.createElement("button");
    own.setAttribute("aria-expanded", "true");
    const panel = document.createElement("div");
    host.append(own, panel);
    document.body.append(host);
    let away = 0;
    listening.push(dismissible(panel, () => (away += 1)));
    press(own);
    expect(away).toBe(0);
    press(document.body);
    expect(away).toBe(1);
  });
});
