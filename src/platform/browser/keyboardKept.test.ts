// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { keyboardKept } from "./keyboardKept";

/** A bench with its own place for the keyboard and a button on it, the keyboard on the button, and a button off the bench. */
function aBench() {
  document.body.innerHTML = '<div id="bench"><div id="home" tabindex="0"></div><p><button id="on">On</button></p></div><button id="off">Off</button>';
  const at = (id: string) => document.getElementById(id) as HTMLButtonElement;
  at("on").focus();
  return { bench: at("bench"), home: at("home"), on: at("on") };
}

describe("the keyboard, kept on a bench as the bench is drawn again", () => {
  beforeEach(() => document.body.replaceChildren());

  it("stays on what it is on while that is on the bench where a hand can reach it", () => {
    const { bench, home, on } = aBench();
    keyboardKept(bench, home);
    expect(document.activeElement).toBe(on);
  });

  it("goes to the bench's own place for it when what it was on was taken away, hidden or switched off", () => {
    const gone: Record<string, (on: HTMLButtonElement) => void> = {
      "taken away": (on) => on.remove(),
      hidden: (on) => {
        if (on.parentElement) on.parentElement.hidden = true;
      },
      "switched off": (on) => (on.disabled = true),
    };
    for (const [how, take] of Object.entries(gone)) {
      const { bench, home, on } = aBench();
      take(on);
      keyboardKept(bench, home);
      expect(document.activeElement, how).toBe(home);
    }
  });
});
