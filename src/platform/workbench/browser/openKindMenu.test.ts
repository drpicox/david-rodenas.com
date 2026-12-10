// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Offer } from "../kindsFor";
import { openKindMenu } from "./openKindMenu";

const opened = (dragged?: Parameters<typeof openKindMenu>[3]) => {
  const host = document.createElement("div");
  document.body.append(host);
  const taken: Offer[] = [];
  let closed = 0;
  openKindMenu(host, aKit, { left: 10, top: 20 }, dragged, (offer) => taken.push(offer), () => (closed += 1));
  const search = host.querySelector("input") as HTMLInputElement;
  const options = () => [...host.querySelectorAll<HTMLElement>("[role=option]")].map((item) => item.dataset["kind"]);
  const key = (name: string) => search.dispatchEvent(new KeyboardEvent("keydown", { key: name }));
  return { host, search, options, key, taken, closed: () => closed };
};

describe("the menu a node is added from", () => {
  it("shows every kind, shelf by shelf, the features' shelves first, at the place it was asked for", () => {
    const { host, options } = opened();
    expect(options()[0]).toBe("nights");
    expect(host.querySelector(".wb-shelf")?.textContent).toBe("Test");
    expect((host.querySelector(".wb-menu") as HTMLElement).style.left).toBe("10px");
  });

  it("narrows to what is typed, and takes the lit one on Enter", () => {
    const { search, options, key, taken, host } = opened();
    search.value = "scatter";
    search.dispatchEvent(new Event("input"));
    expect(options()).toEqual(["scatter"]);
    expect(host.querySelector(".wb-menu-about")?.textContent).toContain("Two columns against each other");
    key("Enter");
    expect(taken.map((offer) => offer.kind.name)).toEqual(["scatter"]);
    expect(host.querySelector(".wb-menu")).toBeNull();
  });

  it("says what the lit kind takes and gives, each pin in its colour, so how it is wired is seen before it is added", () => {
    const { search, host } = opened();
    search.value = "bars";
    search.dispatchEvent(new Event("input"));
    expect(host.querySelector(".wb-menu-pins")?.textContent).toBe("takes table, x, height, faint unless · paints on the board");
    expect(host.querySelector(".wb-menu-pins .wb-dot")?.getAttribute("style")).toBe("--pin: var(--bp-table)");
    search.value = "trend";
    search.dispatchEvent(new Event("input"));
    expect(host.querySelector(".wb-menu-pins")?.textContent).toBe("takes table, along, of · gives for each ten, for each one, over it all");
  });

  it("stands what the lit kind does beside the list, where there is room, with what each input is for and the examples it is found in", () => {
    const host = document.createElement("div");
    document.body.append(host);
    openKindMenu(host, aKit, { left: 0, top: 0, side: true }, undefined, () => {}, () => {}, (kind) => (kind.name === "bars" ? ["Hot nights", "Your own"] : []));
    const search = host.querySelector("input") as HTMLInputElement;
    search.value = "bars";
    search.dispatchEvent(new Event("input"));
    expect(host.querySelector(".wb-menu")?.classList.contains("side")).toBe(true);
    const inputs = [...host.querySelectorAll(".wb-menu-inputs li")].map((item) => item.textContent);
    expect(inputs).toEqual(["table", "x — chosen for you when left empty", "height — chosen for you when left empty", "faint unless — a column that says no, or 0, for the rows to draw faint: a year not measured whole"]);
    expect(host.querySelector(".wb-menu-seen")?.textContent).toBe("In the examples: Hot nights, Your own.");
  });

  it("is no taller than it is told, and keeps the wheel to itself", () => {
    const host = document.createElement("div");
    let outside = 0;
    host.addEventListener("wheel", () => (outside += 1));
    openKindMenu(host, aKit, { left: 0, top: 0, height: 240 }, undefined, () => {}, () => {});
    const menu = host.querySelector(".wb-menu") as HTMLElement;
    expect(menu.style.maxHeight).toBe("240px");
    menu.querySelector("ul")?.dispatchEvent(new WheelEvent("wheel", { bubbles: true, deltaY: 40 }));
    expect(outside).toBe(0);
  });

  it("moves along with the arrows, and closes on Escape taking nothing", () => {
    const { key, taken, closed, host } = opened();
    key("ArrowDown");
    expect(host.querySelector('[aria-selected="true"]')?.getAttribute("data-at")).toBe("1");
    key("Escape");
    expect(taken).toEqual([]);
    expect(closed()).toBe(1);
  });

  it("offers, for a wire pulled out of a table, only what a table goes into, each with the pin it would", () => {
    const { options, host, taken } = opened({ type: "table", side: "output" });
    expect(options()).toContain("bars");
    expect(options()).not.toContain("readout");
    expect((host.querySelector("input") as HTMLInputElement).placeholder).toBe("What does a table go into?");
    (host.querySelector('[data-kind="join"]') as HTMLElement).click();
    expect(taken[0]?.pin).toBe("left");
  });

  it("keeps every key pressed in it to itself, on its list as in its search: the arrows move, and Tab closes it, taking nothing, and moves on", () => {
    const { host, taken, closed } = opened();
    let heard = 0;
    host.addEventListener("keydown", () => (heard += 1));
    const list = host.querySelector("[role=listbox]") as HTMLElement;
    const press = (name: string) => {
      const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
      list.dispatchEvent(event);
      return event;
    };
    press("ArrowDown");
    expect(host.querySelector('[aria-selected="true"]')?.getAttribute("data-at")).toBe("1");
    press("a");
    expect(press("Tab").defaultPrevented).toBe(false);
    expect(heard).toBe(0);
    expect(taken).toEqual([]);
    expect(closed()).toBe(1);
  });

  it("closes on a click anywhere else", () => {
    const { closed } = opened();
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(closed()).toBe(1);
  });
});
