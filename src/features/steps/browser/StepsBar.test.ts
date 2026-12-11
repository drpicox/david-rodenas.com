// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { el } from "../../../platform/browser/el";
import type { BenchSetting } from "../../../platform/plugin/Bench";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { OpenBlueprint } from "../../../platform/workbench/OpenBlueprint";
import { workbenchSaid } from "../../../platform/workbench/said/workbenchSaid";
import { type BarSaid, StepsBar } from "./StepsBar";

const NIGHTS = { title: "Nights", slug: "nights", about: "", text: "n = nights" };
const BARS = { title: "Bars", slug: "bars", about: "", text: "n = nights\nbars table: n" };
const SAID: BarSaid = { instead: "Work on it as nodes and wires", insteadAbout: "The canvas in this place", helpAbout: "Help: how it is read", help: { label: "How it is read", lines: [["Each step", "is a sentence."]], keys: [["Escape", "lets go."]] } };
const stopped: (() => void)[] = [];

/** A bar over a bench on a page, the blueprint it stands over open, and what it asked of the bench. */
function barOver(more: Partial<BenchSetting> = {}, examples = [NIGHTS, BARS]) {
  const setting = { kit: aKit, files: new FilesInBrowser(async () => ""), examples, own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {}, ...more };
  const asked: string[] = [];
  let bar: StepsBar | undefined;
  const work = new OpenBlueprint(setting, () => bar?.show(), { positions: false });
  bar = new StepsBar(work, aKit, setting, workbenchSaid, SAID, { open: (example) => asked.push(`open ${example.title}`), throwAway: (example) => asked.push(`throw ${example.title}`), renamed: () => asked.push("renamed"), chosen: () => ["n"] });
  const home = el("section", { tabindex: -1 }, el("input", { type: "text" }));
  const bench = el("div", { "data-bench": "test" }, bar.element, bar.underBar, home);
  document.body.replaceChildren(bench);
  bar.show();
  stopped.push(() => work.stop());
  return { bar, work, bench, home, asked, key: (name: string) => bar?.element.querySelector<HTMLButtonElement>(`.st-key-${name}`) };
}

afterEach(() => {
  for (const stop of stopped.splice(0)) stop();
  document.body.replaceChildren();
  window.localStorage.clear();
});

describe("the bar over a bench of steps", () => {
  it("offers Undo, Redo and Reset only once there is something to take back or do again, each saying what, and says beside Reset whose the blueprint open is", () => {
    const { work, key, bar } = barOver();
    expect([key("undo")?.disabled, key("redo")?.disabled, key("reset")?.disabled, bar.element.querySelector(".wb-whose")?.textContent]).toEqual([true, true, true, "the page's own"]);
    work.write("n", "place", "X4", true);
    expect([key("undo")?.disabled, key("undo")?.title, key("reset")?.disabled, bar.element.querySelector(".wb-whose")?.textContent]).toEqual([false, `Undo: ${work.undoing} (Ctrl+Z)`, false, "yours"]);
    key("undo")?.click();
    expect([key("undo")?.disabled, key("redo")?.disabled, key("redo")?.title]).toEqual([true, false, `Redo: ${work.redoing} (Ctrl+Shift+Z)`]);
  });

  it("opens one panel at a time right after it, its button saying whether it is open; a panel let go of gives the keyboard in it to the bench first", () => {
    const { bar, key, home, asked } = barOver();
    key("help")?.click();
    expect([bar.underBar.querySelector(".wb-help [role=dialog], .wb-help")?.getAttribute("aria-label"), key("help")?.getAttribute("aria-expanded"), key("help")?.title]).toEqual(["How it is read", "true", "Help: how it is read"]);
    key("text")?.click();
    expect([bar.underBar.querySelector(".wb-help"), bar.underBar.querySelector(".wb-text") !== null, key("help")?.getAttribute("aria-expanded"), key("text")?.getAttribute("aria-expanded")]).toEqual([null, true, "false", "true"]);
    bar.underBar.querySelector<HTMLElement>(".wb-text textarea")?.focus();
    const focused: unknown[] = [];
    const focus = home.focus.bind(home);
    home.focus = (how) => {
      focused.push(how);
      focus(how);
    };
    bar.letGo(home);
    expect([bar.underBar.querySelector(".wb-text"), document.activeElement]).toEqual([null, home]);
    expect(focused, "the page left where it is").toEqual([{ preventScroll: true }]);
    key("examples")?.click();
    [...bar.underBar.querySelectorAll<HTMLButtonElement>("[role=dialog] li button")].find((one) => one.querySelector("strong")?.textContent === "Bars")?.click();
    expect(asked).toEqual(["open Bars"]);
    expect(bar.close(), "nothing left open").toBe(false);
  });

  it("takes Undo and Redo pressed anywhere on the bench, a field among it, and leaves a panel's keys to it; Escape lets go of one thing, and with nothing left is the page's", () => {
    const { bar, bench, home, work } = barOver();
    let open = 1;
    bar.listen(bench, () => (open > 0 ? ((open -= 1), true) : false));
    work.write("n", "place", "X4", true);
    const press = (on: Element | null, key: string, more: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...more });
      on?.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect([press(home.querySelector("input"), "z", { ctrlKey: true }), work.canUndo, work.canRedo]).toEqual([true, false, true]);
    expect([press(home, "z", { ctrlKey: true, shiftKey: true }), work.canUndo]).toEqual([true, true]);
    bar.element.querySelector<HTMLButtonElement>(".st-key-text")?.click();
    expect([press(bar.underBar.querySelector(".wb-text textarea"), "z", { ctrlKey: true }), work.canUndo], "what is written in the text is not the blueprint until it is applied").toEqual([false, true]);
    bar.element.querySelector<HTMLButtonElement>(".st-key-text")?.click();
    expect([press(home, "Escape"), press(home, "Escape")]).toEqual([true, false]);
  });

  it("offers the canvas in its place only where whoever put the bench on the page gave a way to it, and copies a link to the blueprint as it now is", async () => {
    const asked: string[] = [];
    const copied: string[] = [];
    const { bar, work } = barOver({ instead: () => asked.push("instead"), copy: async (link) => void copied.push(link) });
    const instead = bar.element.querySelector<HTMLButtonElement>(".st-key-instead");
    expect([instead?.textContent, instead?.title]).toEqual(["Work on it as nodes and wires", "The canvas in this place"]);
    instead?.click();
    bar.element.querySelector<HTMLButtonElement>(".st-key-link")?.click();
    await Promise.resolve();
    expect([asked, copied, work.notice]).toEqual([["instead"], [work.link()], "A link to this blueprint, as it is now, is copied: whoever opens it sees it so."]);
    expect(barOver().bar.element.querySelector(".st-key-instead")).toBeNull();
  });
});
