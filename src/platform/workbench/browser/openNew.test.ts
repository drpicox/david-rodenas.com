// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { openNew, type Source } from "./openNew";

const SOURCES: readonly Source[] = [
  { kind: "your-data", title: "Your numbers", summary: "A table you paste as text.", shelf: "Tables" },
  { kind: "weather-days", title: "Days of a kind", summary: "How many days of a kind each year at a weather station.", shelf: "Weather" },
  { kind: "weather-months", title: "Weather by month", summary: "A weather station month by month.", shelf: "Weather" },
];


// A panel left open on the page would answer the next test's presses and Escape: off the page, it hears nothing.
afterEach(() => document.body.replaceChildren());

describe("where the data of a new blueprint comes from, asked before it begins", () => {
  it("asks it in words, lists each source by its name and what it is, under the shelf it is kept on, and gives the one chosen, closing", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const taken: string[] = [];
    openNew(host, SOURCES, (kind) => taken.push(kind));
    const panel = host.querySelector<HTMLElement>(".wb-new[role=dialog]");
    expect(panel?.getAttribute("aria-label")).toBe("Where does the data come from?");
    expect(panel?.querySelector("p")?.textContent).toBe("Where does the data come from? A blueprint of your own begins with it, and a picture of it: this browser keeps it, and Examples lists it among yours.");
    const shelves = [...(panel?.querySelectorAll(".wb-shelf") ?? [])].map((shelf) => [shelf.textContent, [...(shelf.nextElementSibling?.querySelectorAll("li button") ?? [])].map((button) => [button.querySelector("strong")?.textContent, button.querySelector("span")?.textContent])]);
    expect(shelves).toEqual([
      ["Tables", [["Your numbers", "A table you paste as text."]]],
      [
        "Weather",
        [
          ["Days of a kind", "How many days of a kind each year at a weather station."],
          ["Weather by month", "A weather station month by month."],
        ],
      ],
    ]);
    const buttons = [...host.querySelectorAll<HTMLButtonElement>(".wb-new li button")];
    expect(document.activeElement, "the keyboard on the first").toBe(buttons[0]);
    buttons[1]?.click();
    expect([taken, host.querySelector(".wb-new")]).toEqual([["weather-days"], null]);
  });

  it("closes on its ✕, and on Escape pressed in it, choosing none and saying it closed, the bench under it hearing nothing of it", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const heard: string[] = [];
    host.addEventListener("keydown", (event) => heard.push(event.key));
    const taken: string[] = [];
    let closed = 0;
    openNew(host, SOURCES, (kind) => taken.push(kind), () => (closed += 1));
    document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect([host.querySelector(".wb-new"), taken, closed, heard]).toEqual([null, [], 1, []]);
    openNew(host, SOURCES, (kind) => taken.push(kind), () => (closed += 1));
    host.querySelector<HTMLButtonElement>(".wb-new .wb-help-close")?.click();
    const close = openNew(host, SOURCES, (kind) => taken.push(kind), () => (closed += 1));
    close();
    close();
    expect([host.querySelector(".wb-new"), taken, closed]).toEqual([null, [], 3]);
  });

  it("closes at a press anywhere else, and at an Escape nothing else answered, choosing none, as anything opened over a page does", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const taken: string[] = [];
    let closed = 0;
    openNew(host, SOURCES, (kind) => taken.push(kind), () => (closed += 1));
    host.querySelector(".wb-new .wb-shelf")?.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    openNew(host, SOURCES, (kind) => taken.push(kind), () => (closed += 1));
    (document.activeElement as HTMLElement | null)?.blur();
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect([host.querySelector(".wb-new"), taken, closed]).toEqual([null, [], 2]);
  });
});
