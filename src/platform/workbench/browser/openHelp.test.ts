// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { workbenchSaid } from "../workbenchSaid";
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
    expect(lines.slice(0, 3)).toEqual(["Choose a node", "Press an output's name", "Drag from a pin"]);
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

  it("says another bench's own lines, in its own look", () => {
    const host = document.createElement("div");
    openHelp(host, { label: "How this display is worked", lines: [["Press a module", "to ask what it does."]], className: "lc-help" });
    expect([host.querySelector(".lc-help")?.getAttribute("aria-label"), host.querySelector(".lc-help li")?.textContent]).toEqual(["How this display is worked", "Press a module to ask what it does."]);
  });
});
