// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import type { Flag } from "../Flag";
import type { FlagStore } from "../FlagStore";
import { flagsInAddress } from "../flagsInAddress";
import { chooseFlag } from "./chooseFlag";

const FLAGS: readonly Flag[] = [{ name: "lcars", description: "a display" }, { name: "search", description: "a search", choices: ["palette", "header"] }];

/** Flags kept in a test: which are on, and which the reader chose. */
function aStore(): FlagStore & { readonly picked: Set<string> } {
  const on = new Set<string>();
  const picked = new Set<string>();
  return {
    picked,
    isOn: (name) => on.has(name),
    set: (name, value) => {
      picked.add(name);
      if (value) on.add(name);
      else on.delete(name);
    },
    chosen: (name) => picked.has(name),
    drawn: () => undefined,
    draw: () => {},
  };
}

const address = () => `${window.location.pathname}${window.location.search}${window.location.hash}`;

describe("a flag the reader chooses on a page, as the canvas asked for instead of the bench a trial showed", () => {
  it("is kept as their choice, and the address that asked for it asks no longer, so that the next load keeps the choice; the rest of the address stays as it was", () => {
    window.history.replaceState({ route: "/projects/blueprints/" }, "", "/projects/blueprints/?lcars=on&from=home#nights");
    const flags = aStore();
    chooseFlag(flags, "lcars", false);
    expect([flags.isOn("lcars"), flags.chosen("lcars")]).toEqual([false, true]);
    expect(address()).toBe("/projects/blueprints/?from=home#nights");
    expect(flagsInAddress(FLAGS, window.location.search), "what the next load reads").toEqual({});
    expect(window.history.state, "the page's place in the history").toEqual({ route: "/projects/blueprints/" });
    window.history.replaceState(null, "", "/projects/?search=palette");
    chooseFlag(flags, "search=header", true);
    expect(address(), "a choice of a flag with choices").toBe("/projects/");
  });

  it("leaves an address that asked nothing of it as it is", () => {
    window.history.replaceState(null, "", "/projects/blueprints/?portfolio=on#nights");
    chooseFlag(aStore(), "lcars", false);
    expect(address()).toBe("/projects/blueprints/?portfolio=on#nights");
  });
});
