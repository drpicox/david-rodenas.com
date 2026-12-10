// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Offer } from "../kindsFor";
import { openKindMenu } from "./openKindMenu";

/** A press as a browser makes one: the pointer comes down, and, unless that is refused, the keyboard goes to the nearest thing around it that can hold it, or nowhere; then the click. */
function pressAsABrowserDoes(target: Element): void {
  target.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  if (target.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }))) {
    const holder = target.closest<HTMLElement>("input, button, select, textarea, a[href], [tabindex]");
    if (holder) holder.focus();
    else (document.activeElement as HTMLElement | null)?.blur();
  }
  target.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

const opened = (dragged?: Parameters<typeof openKindMenu>[3]) => {
  const host = document.createElement("div");
  document.body.append(host);
  const taken: Offer[] = [];
  const closedBy: (Event | undefined)[] = [];
  openKindMenu(host, aKit, { left: 10, top: 20 }, dragged, (offer) => taken.push(offer), (by) => closedBy.push(by));
  const search = host.querySelector("input") as HTMLInputElement;
  const options = () => [...host.querySelectorAll<HTMLElement>("[role=option]")].map((item) => item.dataset["kind"]);
  const key = (name: string) => search.dispatchEvent(new KeyboardEvent("keydown", { key: name }));
  return { host, search, options, key, taken, closed: () => closedBy.length, closedBy };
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

  it("keeps every key pressed in its search to itself: the arrows move, and Tab closes it, taking nothing, and moves on", () => {
    const { host, search, taken, closed } = opened();
    let heard = 0;
    host.addEventListener("keydown", () => (heard += 1));
    const press = (name: string) => {
      const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
      search.dispatchEvent(event);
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

  it("keeps the keyboard in its search when it is pressed anywhere else, so what is typed next still narrows it; a kind pressed is still taken", () => {
    const { host, search, taken } = opened();
    // Where it is asked for, as the canvas does, can hold the keyboard: a press on the menu would hand it there.
    host.tabIndex = 0;
    for (const where of [".wb-menu-about", ".wb-shelf", "[role=listbox]"]) {
      pressAsABrowserDoes(host.querySelector(where)!);
      expect(document.activeElement, `after a press on ${where}`).toBe(search);
    }
    const inSearch = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    search.dispatchEvent(inSearch);
    expect(inSearch.defaultPrevented, "a press in the search, which places its caret").toBe(false);
    pressAsABrowserDoes(host.querySelector('[data-kind="bars"]')!);
    expect(taken.map((offer) => offer.kind.name)).toEqual(["bars"]);
  });

  it("gives the keyboard back to what had it when it opened, once it closes with the keyboard in it: on Escape, on Enter, on Tab", () => {
    for (const key of ["Escape", "Enter", "Tab"]) {
      const host = document.createElement("div");
      const opener = document.createElement("button");
      host.append(opener);
      document.body.append(host);
      opener.focus();
      openKindMenu(host, aKit, { left: 0, top: 0 }, undefined, () => {}, () => {});
      expect(document.activeElement).toBe(host.querySelector(".wb-menu input"));
      document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      expect(host.querySelector(".wb-menu"), `closed on ${key}`).toBeNull();
      expect(document.activeElement, `after ${key}`).toBe(opener);
    }
  });

  it("closes on a press anywhere else, saying which press it was, so that what that press reaches next knows it put the menu away; closed by a key, by no press", () => {
    const { closedBy } = opened();
    const press = new Event("pointerdown", { bubbles: true });
    document.body.dispatchEvent(press);
    expect(closedBy).toEqual([press]);
    const keyed = opened();
    keyed.key("Escape");
    expect(keyed.closedBy).toEqual([undefined]);
  });
});
