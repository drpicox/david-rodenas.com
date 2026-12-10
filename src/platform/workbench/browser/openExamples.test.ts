// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import type { Example } from "../../blueprint/examplesOf";
import { openExamples } from "./openExamples";

const example = (title: string, about = ""): Example => ({ title, slug: title.toLowerCase(), about, text: "" });

describe("the page's blueprints, to open one", () => {
  it("lists each by its title and what it is about, marks the one open, and gives the one chosen, closing", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const [nights, bars] = [example("Nights", "The nights alone."), example("Bars")];
    const taken: Example[] = [];
    openExamples(host, [nights, bars], nights, (chosen) => taken.push(chosen));
    const buttons = [...host.querySelectorAll<HTMLButtonElement>(".wb-examples li button")];
    expect(buttons.map((button) => [button.querySelector("strong")?.textContent, button.querySelector("span")?.textContent ?? "", button.className])).toEqual([
      ["Nights", "The nights alone.", "current"],
      ["Bars", "", ""],
    ]);
    expect(document.activeElement).toBe(buttons[1]);
    buttons[1]?.click();
    expect(taken).toEqual([bars]);
    expect(host.querySelector(".wb-examples")).toBeNull();
  });

  it("marks with ● each the reader changed, which the bench says, and says what ● means: the title is still the title", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const [nights, bars, sea] = [example("Nights", "The nights alone."), example("Bars"), example("Sea")];
    openExamples(host, [nights, bars, sea], bars, () => {}, () => {}, (one) => one !== sea);
    const marks = [...host.querySelectorAll<HTMLButtonElement>(".wb-examples li button")].map((button) => [button.querySelector("strong")?.textContent, button.querySelector(".wb-mine")?.textContent ?? "", button.querySelector(".wb-mine")?.getAttribute("aria-label") ?? ""]);
    expect(marks).toEqual([
      ["Nights", "●", "yours"],
      ["Bars", "●", "yours"],
      ["Sea", "", ""],
    ]);
    expect(host.querySelector(".wb-examples p")?.textContent).toContain("● marks those you changed");
    expect(host.querySelector(".wb-mine")?.getAttribute("title")).toBe("Yours: you changed it, and this browser keeps it so. Reset, with it open, goes back to the page's own.");
    openExamples(host, [nights, bars], nights, () => {});
    expect(host.querySelectorAll(".wb-examples")[1]?.querySelector(".wb-mine"), "a bench that says nothing of which are yours").toBeNull();
  });

  it("closes on Escape pressed in it, choosing none and saying it closed, the bench under it hearing nothing of it", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const heard: string[] = [];
    host.addEventListener("keydown", (event) => heard.push(event.key));
    const taken: Example[] = [];
    let closed = 0;
    openExamples(host, [example("Nights"), example("Bars")], example("Nights"), (chosen) => taken.push(chosen), () => (closed += 1));
    document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect([host.querySelector(".wb-examples"), taken, closed, heard]).toEqual([null, [], 1, []]);
  });
});
