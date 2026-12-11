// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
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

afterEach(() => vi.unstubAllGlobals());

describe("the menu a node is added from", () => {
  it("tells, to be counted, as the words typed into its search come to find nothing: once, however much more is typed that finds nothing, and again after words that found something", () => {
    const host = document.createElement("div");
    document.body.append(host);
    let none = 0;
    openKindMenu(host, aKit, { left: 0, top: 0 }, undefined, () => {}, () => {}, undefined, undefined, () => (none += 1));
    const search = host.querySelector("input") as HTMLInputElement;
    const typed = (words: string) => {
      search.value = words;
      search.dispatchEvent(new Event("input"));
    };
    typed("bars");
    typed("");
    expect(none, "words that find something, and none").toBe(0);
    typed("qqxz");
    typed("qqxzq");
    expect(none).toBe(1);
    typed("ba");
    typed("baqqxz");
    expect(none).toBe(2);
  });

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
    expect(host.querySelector(".wb-menu-pins")?.textContent).toBe("takes table, x, height, faint unless, fitted line, caption · paints on the board");
    expect(host.querySelector(".wb-menu-pins .wb-dot")?.getAttribute("style")).toBe("--pin: var(--bp-table)");
    search.value = "trend";
    search.dispatchEvent(new Event("input"));
    expect(host.querySelector(".wb-menu-pins")?.textContent).toBe("takes table, along, of · gives for each ten, for each one, over it all, fitted line");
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
    expect(inputs).toEqual(["table", "x — chosen for you when left empty", "height — chosen for you when left empty", "faint unless — a column that says no, or 0, for the rows to draw faint: a year not measured whole", "fitted line — what a trend fits through the same columns, drawn over the bars, with how much it changes beside it", "caption — words of your own, said under the picture"]);
    expect(host.querySelector(".wb-menu-seen")?.textContent).toBe("In the examples: Hot nights, Your own.");
  });

  /**
   * What a ＋ on a wire showed on a phone: asked for halfway along a wire near
   * the right edge of the canvas, the menu opened as wide as its type makes
   * it there, wider than it was reckoned, and ran past the edge, its search
   * and what a kind does cut off. It stands as far from the right edge as
   * its stylesheet keeps it from both, on what is narrower than it: on a
   * phone 320 pixels wide, the canvas.
   */
  it("stands inside what holds it, a little clear of its edges, however wide its type makes it: asked for nearer the right edge than it is wide, it opens as far to the left as it must, and no further", () => {
    const sized = (width: number, room: number) => {
      const host = document.createElement("div");
      Object.defineProperty(host, "clientWidth", { value: room });
      const append = host.append.bind(host);
      host.append = (...nodes) => {
        for (const node of nodes) if (node instanceof HTMLElement) Object.defineProperty(node, "offsetWidth", { value: width });
        append(...nodes);
      };
      return host;
    };
    const leftOf = (host: HTMLElement) => (host.querySelector(".wb-menu") as HTMLElement).style.left;
    const near = sized(317, 367);
    openKindMenu(near, aKit, { left: 87, top: 0 }, undefined, () => {}, () => {});
    const roomy = sized(317, 600);
    openKindMenu(roomy, aKit, { left: 87, top: 0 }, undefined, () => {}, () => {});
    const narrow = sized(317, 300);
    openKindMenu(narrow, aKit, { left: 87, top: 0 }, undefined, () => {}, () => {});
    expect([leftOf(near), leftOf(roomy), leftOf(narrow)]).toEqual(["46px", "87px", "4px"]);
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
    expect((host.querySelector("input") as HTMLInputElement).placeholder).toBe("What could a table go into?");
    (host.querySelector('[data-kind="join"]') as HTMLElement).click();
    expect(taken[0]?.pin).toBe("left");
  });

  it("offers, for a wire pulled out of an input that takes a table, only what gives one, asking what it could come from, as it asks what some words could go into", () => {
    const { options, host } = opened({ type: "table", side: "input" });
    expect(options()).toContain("nights");
    expect(options()).not.toContain("bars");
    expect((host.querySelector("input") as HTMLInputElement).placeholder).toBe("What could a table come from?");
    expect((opened({ type: "text", side: "output" }).host.querySelector("input") as HTMLInputElement).placeholder).toBe("What could some words go into?");
  });

  it("marks none of the words typed into its search as misspelt: a kind's name, filter or summ, is no dictionary's word", () => {
    expect(opened().search.getAttribute("spellcheck")).toBe("false");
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

  /** Marta's phone raised its keyboard over the canvas as the menu opened, its search handed the keyboard. */
  it("under fingers, leaves its search without the keyboard, which a phone raises over what it is opened on: the menu holds the keyboard, answering its keys, until the search is tapped, or a letter typed asks for it, and a key that types nothing does not", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", media: query }));
    const { host, search } = opened();
    const menu = host.querySelector<HTMLElement>(".wb-menu")!;
    expect(document.activeElement, "opened").toBe(menu);
    menu.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    expect(host.querySelector('[aria-selected="true"]')?.getAttribute("data-at"), "an arrow").toBe("1");
    const inSearch = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    search.dispatchEvent(inSearch);
    expect(inSearch.defaultPrevented, "a tap on the search, which takes the keyboard").toBe(false);
    for (const [key, ctrlKey] of [["Shift", false], ["z", true]] as const) {
      menu.dispatchEvent(new KeyboardEvent("keydown", { key, ctrlKey, bubbles: true, cancelable: true }));
      expect(document.activeElement, `${ctrlKey ? "Ctrl+" : ""}${key}, which types nothing`).toBe(menu);
    }
    menu.dispatchEvent(new KeyboardEvent("keydown", { key: "b", bubbles: true, cancelable: true }));
    expect(document.activeElement, "a letter typed").toBe(search);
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

  /** What the review of the LCARS display found: its Add pressed again by a hand put the menu away as the press began, and its click opened it again, where the keyboard's put it away. */
  it("leaves a press on the button of its own bench that says it opens it and that it is open to that button, which puts it away itself; a panel's button open beside it, a button of another bench, or one that says nothing, closes it", () => {
    const bench = document.createElement("section");
    bench.dataset["bench"] = "";
    const button = (...said: readonly string[]) => {
      const made = document.createElement("button");
      for (const name of said) made.setAttribute(name, name === "aria-haspopup" ? "dialog" : "true");
      return made;
    };
    const opener = button("aria-haspopup", "aria-expanded");
    const silent = button();
    const panel = button("aria-expanded");
    const elsewhere = button("aria-haspopup", "aria-expanded");
    const host = document.createElement("div");
    bench.append(opener, silent, panel, host);
    document.body.append(bench, elsewhere);
    const closedBy: (Event | undefined)[] = [];
    const open = () => openKindMenu(host, aKit, { left: 10, top: 20 }, undefined, () => {}, (by) => closedBy.push(by));
    open();
    opener.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect([closedBy.length, host.querySelector(".wb-menu") !== null], "its own button").toEqual([0, true]);
    silent.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(closedBy.length, "a button that says nothing").toBe(1);
    open();
    panel.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(closedBy.length, "the button of a panel open beside it, as the text can be at the canvas").toBe(2);
    open();
    elsewhere.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(closedBy.length, "a button of another bench").toBe(3);
  });
});
