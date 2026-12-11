// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import type { Example } from "../../../platform/blueprint/text/examplesOf";
import { kitOf } from "../../../platform/blueprint/kitOf";
import type { NodeKind } from "../../../platform/blueprint/NodeKind";
import type { BenchSetting } from "../../../platform/plugin/Bench";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { LcarsConsole } from "./LcarsConsole";

const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
/**
 * Waited on, a settle at a time, until it holds, or two seconds of settles
 * have gone by: a run comes a moment after what asked for it, and on a busy
 * machine later than one settle, which a check made while other work ran
 * found, refusing a commit. What it was to come to, the expect after it says.
 */
const until = async (holds: () => boolean) => {
  for (let tries = 0; tries < 400 && !holds(); tries += 1) await settle();
};
const anExample = (text: string, title = "", about = ""): Example => ({ title, slug: title.toLowerCase().replace(/\W+/g, "-"), about, text });

/** A console on the page with a blueprint — or several — what it keeps of each, the reader's own versions it starts with, and what it copies. */
function display(example: string | readonly Example[], more: Partial<BenchSetting> = {}, left: Readonly<Record<string, string>> = {}) {
  const kept: (string | null)[] = [];
  const opened: Example[] = [];
  const copied: string[] = [];
  const examples = typeof example === "string" ? [anExample(example)] : example;
  const console = new LcarsConsole({
    kit: aKit,
    files: new FilesInBrowser(async () => ""),
    examples,
    own: { get: (one) => left[one.title] ?? null, set: (_, text) => kept.push(text) },
    opened: (one) => opened.push(one),
    linkTo: (_, text) => `link:${text}`,
    copy: async (text) => void copied.push(text),
    ...more,
  });
  document.body.replaceChildren(console.element);
  console.wake();
  made.push(console);
  const element = console.element;
  const module = (id: string) => element.querySelector<HTMLButtonElement>(`.lc-module[data-node="${id}"]`);
  const key = (name: string) => element.querySelector(`.lc-key-${name}`) as HTMLButtonElement;
  const modules = () => [...element.querySelectorAll<HTMLElement>(".lc-module")].map((each) => each.dataset["node"]);
  const status = () => element.querySelector(".lc-status")?.textContent ?? "";
  return { console, element, kept, opened, copied, module, key, modules, status };
}

/** Every console a test put on the page, taken off it after: one left on the whole window would answer the next test's Escape. */
const made: LcarsConsole[] = [];
/** The browser gone back in its history: told once it has, as a page is. */
const travelled = () => new Promise<void>((resolve) => window.addEventListener("popstate", () => setTimeout(resolve, 0), { once: true }));
const press = (element: Element, name: string, extra: KeyboardEventInit = {}) => element.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...extra }));
const Pointer = (window.PointerEvent ?? MouseEvent) as typeof MouseEvent;
const point = (target: Element, type: string, x = 0, y = 0) => target.dispatchEvent(new Pointer(type, { bubbles: true, button: 0, clientX: x, clientY: y }));
/** A hand that takes hold of one thing, goes over another, and lets go there. */
const drag = (from: Element, to: Element, x = 300, y = 20) => {
  point(from, "pointerdown");
  point(to, "pointermove", x, y);
  point(to, "pointerup", x, y);
};

afterEach(() => {
  for (const console of made.splice(0)) console.stop();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

const NIGHTS = 'place = dial "Station" value: X4\nn = nights place: place\nbars "Nights a year" table: n';

describe("a blueprint on the display of a starship", () => {
  it("is drawn as modules and conduits, laid out by the display, and paints its pictures on the board once it has run", async () => {
    const { element, modules, module } = display(NIGHTS);
    expect(modules()).toEqual(["place", "n", "bars"]);
    expect(element.querySelectorAll(".lc-conduit").length).toBe(2);
    expect(element.querySelector(".lc-flow .lc-deck-said")?.textContent).toBe("3 modules · 2 conduits");
    expect(module("n")?.classList.contains("idle")).toBe(true);
    await settle();
    expect(module("n")?.querySelector(".lc-ins .lc-tab")?.textContent).toBe("place");
    expect(module("n")?.querySelector(".lc-outs .lc-tab")?.textContent).toBe("5");
    expect(module("n")?.querySelector(".lc-said")?.textContent).toBe("5 rows · year, nights");
    expect([...(module("bars")?.querySelectorAll(".lc-row") ?? [])].map((row) => row.textContent)).toEqual(["xyear", "heightnights"]);
    expect(module("place")?.querySelector(".lc-said")?.textContent).toBe("Dial · el Raval");
    expect(element.querySelector(".wb-board figcaption")?.textContent).toBe("Nights a year");
    expect([...element.querySelectorAll(".lc-lights i")].map((light) => light.className)).toEqual(["done", "done", "done"]);
  });

  it("is headed by what the example open is called and is about, said whole where the pointer rests, where a short window cuts it, and by which of the page's it is", () => {
    const { element, key } = display([anExample("n = nights", "Hot nights", "The nights alone."), anExample("m = nights", "Bars")]);
    expect(element.querySelector(".lc-title")?.textContent).toBe("Hot nights");
    expect([element.querySelector(".lc-about")?.textContent, element.querySelector<HTMLElement>(".lc-about")?.title]).toEqual(["The nights alone.", "The nights alone."]);
    expect(element.querySelector(".lc-count")?.textContent).toBe("Blueprint 1 of 2");
    expect(key("examples").querySelector(".lc-key-code")?.textContent).toBe("01-02");
  });

  it("says of a module held back, asked, the module that holds it back, by its title, however far back it stands", async () => {
    const { element, module } = display('mine = your-data "Your numbers" text: ""\nfit = trend table: mine\nreadout "Each decade" value: fit.per-ten');
    await settle();
    module("readout")?.click();
    expect(element.querySelector(".lc-query-said")?.textContent).toBe("held back by Your numbers");
  });

  it("says what a module pressed is, what it takes and what it gives, with a look at it", async () => {
    const { element, module } = display(NIGHTS);
    await settle();
    expect(element.querySelector<HTMLElement>(".lc-query")?.hidden).toBe(true);
    module("n")?.click();
    const query = element.querySelector(".lc-query") as HTMLElement;
    expect(query.hidden).toBe(false);
    expect(module("n")?.getAttribute("aria-pressed")).toBe("true");
    expect(query.querySelector(".lc-query-name")?.textContent).toBe("Nights");
    expect(query.querySelector(".lc-query-summary")?.textContent).toBe("the nights of each year, made up for a test");
    expect(query.querySelector(".lc-query-said")?.textContent).toBe("5 rows · year, nights");
    expect(query.querySelector('.lc-take[data-pin="from"] input[type="number"]')).not.toBeNull();
    expect(query.querySelector('.lc-give[data-pin="table"] .bp-peek-said')?.textContent).toBe("a table: 5 rows · year, nights");
    expect(query.querySelector('.lc-give[data-pin="table"] table')?.textContent).toContain("2004");
  });

  it("says which module a wired input comes from, and goes there when that is pressed", async () => {
    const { element, module } = display(NIGHTS);
    await settle();
    module("n")?.click();
    const from = element.querySelector('.lc-take[data-pin="place"] .lc-from') as HTMLButtonElement;
    expect(from.textContent).toBe("Station");
    expect(element.querySelector('.lc-take[data-pin="place"] select')).toBeNull();
    from.click();
    expect(module("place")?.getAttribute("aria-pressed")).toBe("true");
    expect(element.querySelector(".lc-query-name")?.textContent).toBe("Station");
    expect(element.querySelector(".lc-query-kind")?.textContent).toBe("Dial");
  });

  it("lets go of a module pressed again, or left with Escape", async () => {
    const { element, module } = display(NIGHTS);
    await settle();
    module("n")?.click();
    module("n")?.click();
    expect(element.querySelector<HTMLElement>(".lc-query")?.hidden).toBe(true);
    module("bars")?.click();
    press(module("bars")!, "Escape");
    expect(module("bars")?.getAttribute("aria-pressed")).toBe("false");
  });

  it("runs again when a value is written on the module chosen, and keeps the reader's version, without where anything stands", async () => {
    const { element, module, kept } = display("n = nights\nbars table: n");
    await settle();
    module("n")?.click();
    const from = element.querySelector('.lc-take[data-pin="from"] input[type="number"]') as HTMLInputElement;
    from.value = "2010";
    from.dispatchEvent(new Event("change"));
    await settle();
    expect(element.querySelector(".wb-board svg title")?.textContent).toBe("2010: 10 nights");
    expect(kept.at(-1)).toBe("n = nights from: 2010\nbars table: n");
    expect(element.querySelector('.lc-take[data-pin="from"] input[type="number"]')).toBe(from);
    expect(module("n")?.querySelector(".lc-told")?.textContent).toBe("from2010");
  });

  it("asks a module whose table nothing feeds where it reads from, as a list of what could feed it, and runs the conduit from the one chosen: never a field to write a table in, where words typed were handed to the run as a table, and threw", async () => {
    const thrown: unknown[] = [];
    const heard = (event: ErrorEvent) => thrown.push(event.error);
    window.addEventListener("error", heard);
    const { element, module, kept, status } = display('n = nights "Hot nights"\nbars table: n\nk = keep');
    await settle();
    module("k")?.click();
    const take = () => element.querySelector('.lc-take[data-pin="table"]')!;
    expect(take().querySelector("input, textarea"), "a field to write a table in").toBeNull();
    const list = take().querySelector("select")!;
    expect([...list.options].map((option) => option.textContent)).toEqual(["Choose…", "Hot nights"]);
    list.selectedIndex = 1;
    list.dispatchEvent(new Event("change"));
    expect(status()).toBe("Hot nights now feeds Keep rows.");
    await until(() => status() !== "Hot nights now feeds Keep rows.");
    expect(status(), "once it has run").toBe("Hot nights now feeds Keep rows. What could come after Keep rows is offered in turn.");
    const chosen = take().querySelector("select");
    expect([chosen?.options[chosen.selectedIndex]?.textContent, take().querySelector(".lc-cut")?.textContent, element.querySelector(".lc-query-said")?.textContent]).toEqual(["Hot nights", "Cut", "changes no answer · 5 of 5 rows · choose a value"]);
    expect(kept.at(-1)).toBe('n = nights "Hot nights"\nbars table: n\nk = keep table: n');
    window.removeEventListener("error", heard);
    expect(thrown).toEqual([]);
  });

  it("lets a keyboard alone choose where a table reads from, one module after another as the keys go down the list, each conduit run in place of the last, the list and the keyboard kept: the list once went at the first key, running a conduit from whatever that landed on", async () => {
    const { element, module, key, status } = display('a = nights "Hot nights"\nb = nights "Cool nights"\nc = nights "Warm nights"\nk = keep');
    await settle();
    module("k")?.click();
    const list = element.querySelector<HTMLSelectElement>('.lc-take[data-pin="table"] select')!;
    list.focus();
    // What a browser does with a closed list at each ArrowDown on Windows and Linux, or at each letter typed: the next chosen, and said to be.
    for (const at of [1, 2, 3]) {
      list.selectedIndex = at;
      list.dispatchEvent(new Event("change"));
    }
    await until(() => status() !== "Warm nights now feeds Keep rows.");
    const reads = () => [...element.querySelectorAll<HTMLElement>(".lc-conduit")].map((conduit) => conduit.dataset["key"]).filter((wire) => wire?.startsWith("wire:k.table:"));
    const shown = () => list.options[list.selectedIndex]?.textContent;
    expect([element.querySelector('.lc-take[data-pin="table"] select'), document.activeElement, shown(), reads(), status()]).toEqual([list, list, "Warm nights", ["wire:k.table:c.table"], "Warm nights now feeds Keep rows. What could come after Keep rows is offered in turn."]);
    // Each one chosen is a step Undo takes back, as a value chosen in any list is.
    key("undo").click();
    expect([shown(), reads()]).toEqual(["Cool nights", ["wire:k.table:b.table"]]);
  });

  it("keeps every row of a filter given another column at the query, as the workbench does, and says what it asked before", async () => {
    const { element, module, status } = display('t = your-data text: "year, whole\\n2008, yes\\n2007, yes\\n2009, no"\nwhole = keep "Only the whole years" table: t column: whole is: equals value: yes');
    await settle();
    module("whole")?.click();
    const column = element.querySelector('.lc-take[data-pin="column"] select') as HTMLSelectElement;
    column.value = "year";
    column.dispatchEvent(new Event("change"));
    expect(status()).toBe("Before: whole equals yes. Now: year is at least 2007, keeping every row. Undo brings it back.");
    await settle();
    expect(element.querySelector(".lc-query-said")?.textContent).toBe("3 of 3 rows");
  });

  it("offers what could come after the module chosen, and adds it fed when pressed, chosen in turn", async () => {
    const { element, module, modules, status, key } = display("n = nights");
    await settle();
    expect(element.querySelector<HTMLElement>(".lc-next")).not.toBeNull();
    module("n")?.click();
    const offered = () => [...element.querySelectorAll<HTMLButtonElement>(".lc-next button")];
    expect(offered()[0]?.textContent, "keeping some rows first").toBe("Keep some years…");
    expect(offered().map((pad) => pad.textContent)).toContain("Trend of nights");
    offered().find((pad) => pad.textContent === "Trend of nights")?.click();
    expect(modules()).toEqual(["n", "trend"]);
    expect(element.querySelectorAll(".lc-conduit").length).toBe(1);
    expect(module("trend")?.getAttribute("aria-pressed")).toBe("true");
    expect(status(), "called by the title it stands under").toContain("Trend: added, fed from Nights.");
    expect(key("undo").title, "Undo, in the display's own words, as its help says them").toBe("Undo: Trend added, fed from Nights (Ctrl+Z)");
    await settle();
    expect(offered().map((pad) => pad.textContent)).toContain("On the board: for each ten");
  });

  /** What the review of the display found, where the canvas's row under it says that what could come next is coming: nothing offered after a module whose data was on its way, and nothing said of it. */
  it("says at Next, under the module asked, that what could come after it is offered once the data on its way has come, and whose; and offers it once it has", async () => {
    let arrive = (_: string) => {};
    const nights = aKit.kinds.get("nights")!;
    const far: NodeKind = { ...nights, name: "far", title: "Far", run: (values, context) => (context.read("/data/far.json"), nights.run(values, context)) };
    const kit = kitOf([...aKit.kinds.values(), far], [...aKit.types.values()]);
    const { element, module } = display("f = far\nk = keep table: f", { kit, files: new FilesInBrowser(() => new Promise((resolve) => (arrive = resolve))) });
    await settle();
    const next = () => element.querySelector<HTMLElement>(".lc-next")!;
    module("k")?.click();
    await until(() => next().textContent !== "Next");
    expect([next().hidden, next().textContent, next().querySelectorAll("button").length]).toEqual([false, "Nextoffered once Far's data has come.", 0]);
    arrive("");
    await until(() => next().querySelectorAll("button").length > 0);
    expect([next().hidden, next().querySelector(".lc-next-coming"), next().querySelectorAll("button").length > 0]).toEqual([false, null, true]);
  });

  /** What the review of the blueprints' words found: the display said what the canvas does, Trend added, wired from Nights, where its help says modules and conduits, and fed. */
  it("names what its text applied did to the flow in its own words, modules and conduits, as its help does: Undo and Redo, and the line", () => {
    const { element, key } = display("n = nights\nm = nights from: 2001\nbars table: n");
    const apply = (text: string) => {
      key("text").click();
      (element.querySelector(".wb-text-area") as HTMLTextAreaElement).value = text;
      (element.querySelector(".wb-apply") as HTMLButtonElement).click();
    };
    apply("n = nights\nm = nights from: 2001\nbars = bars table: m");
    expect(key("undo").title, "a conduit run").toBe("Undo: Nights fed into Bars (Ctrl+Z)");
    apply("n = nights\nm = nights from: 2001\nbars = bars");
    expect(key("undo").title, "taken away").toBe("Undo: conduit into Bars taken away (Ctrl+Z)");
    apply("n = nights\nm = nights from: 2001\nbars = bars\na = nights\nb = nights\nc = nights\nd = nights");
    expect(key("undo").title, "many added").toBe("Undo: 4 modules added (Ctrl+Z)");
    key("undo").click();
    expect([key("redo").title, element.querySelector(".lc-status")?.textContent]).toEqual(["Redo: 4 modules added (Ctrl+Shift+Z)", "Undone: 4 modules added. Redo does it again."]);
  });

  /** The fourth task of the study of the blueprints, at the display as at the canvas: a filter added after a table it read stood apart, and the answers stayed as they were. */
  it("puts what Next offers into the flow where it changes nothing yet: what read the module reads it, said, and one Undo takes it all back", async () => {
    const { element, module, kept, status, key } = display("n = nights\nbars table: n\ntrend table: n y: nights");
    await settle();
    module("n")?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".lc-next button")].find((pad) => pad.textContent === "Keep some years…")?.click();
    expect(kept.at(-1)).toBe("n = nights\nbars table: keep\ntrend table: keep y: nights\nkeep = keep table: n column: year is: at-least value: 2000");
    expect(module("keep")?.getAttribute("aria-pressed")).toBe("true");
    expect(status(), "called by the title it stands under").toBe("Keep rows: put in after Nights; Bars and Trend now read it.");
    await until(() => status() !== "Keep rows: put in after Nights; Bars and Trend now read it.");
    expect(status(), "once it has run").toBe("Keep rows: put in after Nights; Bars and Trend now read it. What could come after Keep rows is offered in turn.");
    key("undo").click();
    expect(kept.at(-1)).toBeNull();
    module("n")?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".lc-next button")].find((pad) => pad.textContent === "Summary of nights")?.click();
    expect([module("summary")?.querySelector(".lc-name")?.textContent, status()], "set beside, called by the title it stands under too").toEqual(["Sum up", "Sum up: added, fed from Nights."]);
  });

  it("puts what ADD adds in after the module chosen, where it takes what that one gives, and says so while its menu is open", async () => {
    const { element, module, kept, status, key, modules } = display("n = nights\nbars table: n");
    await settle();
    module("n")?.click();
    key("add").click();
    expect(status()).toBe("Choose what comes after Nights, typing to narrow it; Escape closes the menu. It goes in after it, as Next puts what it offers.");
    element.querySelector<HTMLElement>('.wb-menu [data-kind="keep"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(kept.at(-1)).toBe("n = nights\nbars table: keep\nkeep = keep table: n");
    expect(status()).toBe("Keep rows: put in after Nights; Bars now reads it.");
    module("bars")?.click();
    key("add").click();
    element.querySelector<HTMLElement>('.wb-menu [data-kind="keep"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(modules(), "a module that takes nothing Bars gives, standing on its own").toEqual(["n", "bars", "keep", "keep-2"]);
    expect(kept.at(-1)).toBe("n = nights\nbars table: keep\nkeep = keep table: n\nkeep");
  });

  /** What the review of the step that goes into the chain found on the canvas, and the display said no better: a step set beside what it would have changed, with nothing to say that nothing read it. */
  it("says of a module ADD sets beside the flow it would have changed that nothing reads it yet, and what reads what it follows as before", async () => {
    const { element, module, kept, status, key } = display("n = nights\nbars table: n\ntrend table: n y: nights");
    await settle();
    module("n")?.click();
    key("add").click();
    element.querySelector<HTMLElement>('.wb-menu [data-kind="group"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(kept.at(-1)).toBe("n = nights\nbars table: n\ntrend table: n y: nights\ngroup table: n");
    expect(status()).toBe("Group: added beside Nights, fed from it; nothing reads it yet, and Bars and Trend read Nights as before.");
  });

  /**
   * What the review of the step that goes into the chain found with a dial
   * chosen: ADD said it chose what came after the dial, and the dial's value
   * went into the column of the filter taken.
   */
  it("puts nothing after a module that nothing comes after, a picture, which gives nothing, or a dial, which a hand wires into what it turns: ADD says what it says with nothing chosen, and what is taken stands on its own", async () => {
    for (const chosen of ["bars", "place"]) {
      const { element, module, kept, status, key } = display(NIGHTS);
      await settle();
      module(chosen)?.click();
      key("add").click();
      expect(status(), chosen).toBe("Choose what to add, typing to narrow it; Escape closes the menu. What it needs is run to it once it is there.");
      element.querySelector<HTMLElement>('.wb-menu [data-kind="keep"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      expect(kept.at(-1)?.split("\n").at(-1), chosen).toBe("keep");
    }
  });

  /**
   * What the review of the step that put the canvas's menu of kinds in the
   * part of it seen found at the display on a phone: ADD opened the menu at
   * the top of the decks whatever was seen of them, where it ran under the
   * site's prompt at the window's foot; and once the decks were scrolled up
   * past the window's top, it opened there, out of sight.
   */
  it("opens the menu of kinds inside the part of the decks a reader sees, clear of the site's prompt, at the top of the window where they run past it; where too little of them is seen, it brings them into view first, as little as it must", async () => {
    vi.stubGlobal("innerHeight", 844);
    const { element, key } = display(NIGHTS);
    await settle();
    const decks = element.querySelector<HTMLElement>(".lc-body")!;
    let top = 375;
    vi.spyOn(decks, "getBoundingClientRect").mockImplementation(() => new DOMRect(107, top, 255, 1144));
    const prompt = document.createElement("section");
    prompt.append(document.createElement("span"));
    document.body.append(prompt);
    vi.spyOn(prompt, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 787, 390, 57));
    document.elementFromPoint = (_, y) => (y >= 787 ? prompt.firstElementChild : decks);
    const brought: ScrollIntoViewOptions[] = [];
    decks.scrollIntoView = (options) => {
      brought.push(options as ScrollIntoViewOptions);
      top = 0;
    };
    /** Whether the menu stands on the window, below its top and the decks', above the prompt. */
    const seen = () => {
      const menu = element.querySelector<HTMLElement>(".wb-menu")!;
      const from = top + Number.parseFloat(menu.style.top);
      return from >= Math.max(top, 0) && from + Number.parseFloat(menu.style.maxHeight) <= 787;
    };
    try {
      const said: unknown[] = [];
      for (const [at, decksTop] of [["the decks' top in view, their foot under the prompt", 375], ["the decks run past the window's top", -600], ["the decks' top just above the prompt", 700]] as const) {
        top = decksTop;
        key("add").click();
        said.push([at, seen()]);
        key("add").click();
      }
      expect([said, brought]).toEqual([
        [
          ["the decks' top in view, their foot under the prompt", true],
          ["the decks run past the window's top", true],
          ["the decks' top just above the prompt", true],
        ],
        [{ block: "nearest", behavior: "instant" }],
      ]);
    } finally {
      Reflect.deleteProperty(document, "elementFromPoint");
    }
  });

  /**
   * What the review of the display's menu found: it opened at the top of
   * what was seen of the decks, over the line held there, which says how to
   * choose from it; on the whole window, at the top of the decks however far
   * they were scrolled, out of sight; and far from the module it was asked
   * to put something after, and from where a conduit was let go.
   */
  it("opens the menu of kinds below the line held at the top of the decks, which says how to choose from it, and where the reader is: under the module chosen, where a conduit was let go on nothing, or a quarter of the way down what is seen of the decks, however far they are scrolled", async () => {
    vi.stubGlobal("innerHeight", 1000);
    const { element, key, module } = display("n = nights\nbars table: n");
    await settle();
    const decks = element.querySelector<HTMLElement>(".lc-body")!;
    let top = 100;
    const was = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      if (this === decks) return new DOMRect(200, top, 1000, 2000);
      // Held at the top of the window, as a line held sticky is, once the decks run past it.
      if (this.matches(".lc-status")) return new DOMRect(220, Math.max(top + 20, 0), 900, 40);
      if (this.matches('.lc-module[data-node="n"]')) return new DOMRect(260, top + 200, 200, 60);
      return was.call(this);
    });
    document.elementFromPoint = () => decks;
    /** Where the menu stands on the window, its top and its left, and whether it stands whole below the line and above the window's foot. */
    const menu = () => {
      const open = element.querySelector<HTMLElement>(".wb-menu")!;
      const at = { x: 200 + Number.parseFloat(open.style.left) - decks.scrollLeft, y: top + Number.parseFloat(open.style.top) - decks.scrollTop };
      const line = element.querySelector(".lc-status")!.getBoundingClientRect().bottom;
      return { ...at, clear: at.y > line && at.y + Number.parseFloat(open.style.maxHeight) <= 1000 };
    };
    try {
      key("add").click();
      expect(menu(), "nothing chosen: a quarter of the way down what is seen below the line").toEqual({ x: 208, y: 160 + (1000 - 160) / 4, clear: true });
      key("add").click();
      module("n")?.click();
      key("add").click();
      expect(menu(), "under the module chosen").toEqual({ x: 260, y: 366, clear: true });
      key("add").click();
      drag(module("n")!.querySelector(".lc-outs .lc-tab")!, element.querySelector(".lc-schematic")!, 500, 520);
      expect(menu(), "where the conduit was let go").toEqual({ x: 500, y: 520, clear: true });
      // The menu let go of, then the module chosen.
      press(element, "Escape");
      press(element, "Escape");
      top = -600;
      key("add").click();
      expect(menu(), "the decks run past the window's top, the line held at it").toEqual({ x: 208, y: 40 + (1000 - 40) / 4, clear: true });
      key("add").click();
      key("full").click();
      top = 60;
      decks.scrollTop = 800;
      key("add").click();
      expect(menu(), "on the whole window, the decks scrolled down inside themselves").toEqual({ x: 208, y: 120 + (1000 - 120) / 4, clear: true });
    } finally {
      Reflect.deleteProperty(document, "elementFromPoint");
    }
  });

  it("takes the module chosen away, with Remove or with Delete, and brings it back with Undo", async () => {
    const { element, module, modules, key } = display(NIGHTS);
    await settle();
    expect(key("undo").disabled).toBe(true);
    module("bars")?.click();
    (element.querySelector(".lc-remove") as HTMLButtonElement).click();
    expect(modules()).toEqual(["place", "n"]);
    expect(element.querySelector<HTMLElement>(".lc-query")?.hidden).toBe(true);
    key("undo").click();
    expect(modules()).toEqual(["place", "n", "bars"]);
    module("n")?.click();
    press(module("n")!, "Delete");
    expect(modules(), "the dial that turned it, and nothing else, gone with it").toEqual(["bars"]);
    press(element, "z", { ctrlKey: true });
    expect(modules()).toEqual(["place", "n", "bars"]);
    key("redo").click();
    expect(modules()).toEqual(["bars"]);
  });

  it("takes back, at one press of Undo, a year typed into a field of the module asked and the field left; or with Ctrl+Z in the field itself, which keeps the keyboard and shows what it held", async () => {
    const { element, module, key } = display(NIGHTS);
    await settle();
    module("n")?.click();
    const field = () => element.querySelector<HTMLInputElement>('.lc-take[data-pin="from"] input')!;
    const typed = (...values: string[]) => {
      field().focus();
      for (const value of values) {
        field().value = value;
        field().dispatchEvent(new Event("input", { bubbles: true }));
      }
    };
    typed("2", "20", "201", "2015");
    field().dispatchEvent(new Event("change", { bubbles: true }));
    field().blur();
    key("undo").click();
    expect([field().value, key("undo").disabled, key("redo").disabled]).toEqual(["", true, false]);
    typed("1", "19", "199", "1999");
    expect(press(field(), "z", { ctrlKey: true }), "taken from the field's own Undo").toBe(false);
    expect([field().value, document.activeElement === field(), key("undo").disabled]).toEqual(["", true, true]);
    press(field(), "y", { ctrlKey: true });
    expect([field().value, document.activeElement === field()]).toEqual(["1999", true]);
    press(field(), "z", { ctrlKey: true, altKey: true });
    expect(field().value, "with Alt, a letter of some keyboards: the field's").toBe("1999");
  });

  it("takes a module out of the flow it stood in, with Remove or with Delete, and joins the flow again: what read it reads what fed it, as the line says; Undo puts it back", async () => {
    const { element, module, modules, key, kept, status } = display('n = nights\nkeep table: n\nbars "Nights a year" table: keep\ntrend table: keep y: nights');
    await settle();
    module("keep")?.click();
    (element.querySelector(".lc-remove") as HTMLButtonElement).click();
    expect([modules(), kept.at(-1)]).toEqual([["n", "bars", "trend"], 'n = nights\nbars "Nights a year" table: n\ntrend table: n y: nights']);
    expect(status()).toBe("Keep rows: taken out; Nights a year and Trend now read Nights. Undo brings it back.");
    key("undo").click();
    module("n")?.click();
    press(module("n")!, "Delete");
    expect(status(), "a module that stood in no flow, taken away with its conduits").toBe("Taken out, with its conduits. Undo brings it back.");
    expect(kept.at(-1)).toBe('keep = keep\nbars "Nights a year" table: keep\ntrend table: keep y: nights');
    key("help").click();
    expect(element.querySelector(".lc-help ul")?.textContent, "and the help says so").toContain("Remove takes the one chosen out, and joins again the flow it stood in: whatever read it reads what fed it, and a dial that turned nothing else goes with it;");
    expect(element.querySelector(".lc-help .wb-help-keys + ul")?.textContent, "and Delete among the keys").toContain("Delete, or Backspace, takes the module chosen out, as Remove does");
  });

  /** What the review of Delete found at the display as on the canvas: the filter of the season taken out, SEASON stayed on the board, turning nothing. */
  it("takes out with a module, in the same step, a dial that turned nothing else, which the board then no longer shows, as the line says; Undo brings both back", async () => {
    const { element, module, modules, key, status } = display('from = dial "From" value: 2002\nn = nights\nkeep table: n column: year is: at-least value: from\nbars "Nights a year" table: keep');
    await settle();
    const dials = () => [...element.querySelectorAll(".wb-board .wb-dial-name")].map((name) => name.textContent);
    expect(dials()).toEqual(["From"]);
    module("keep")?.click();
    (element.querySelector(".lc-remove") as HTMLButtonElement).click();
    expect([modules(), status()]).toEqual([["n", "bars"], "Keep rows: taken out; Nights a year now reads Nights; From, which turned nothing else, went with it. Undo brings them back."]);
    await settle();
    expect(dials()).toEqual([]);
    key("undo").click();
    await settle();
    expect([modules(), dials()]).toEqual([["from", "n", "keep", "bars"], ["From"]]);
    module("n")?.click();
    press(module("n")!, "Delete");
    expect(status(), "a module that stood in no flow, taken away with its conduits").toBe("Taken out, with its conduits. Undo brings it back.");
    const away = display('place = dial "Station" value: X4\nn = nights place: place\nbars table: n');
    await settle();
    away.module("n")?.click();
    press(away.module("n")!, "Delete");
    expect(away.status()).toBe("Taken out, with its conduits, and Station, which turned nothing else. Undo brings them back.");
  });

  it("keeps the keyboard on the display when the module it is on is taken away with Delete, so what is typed next is still the display's", async () => {
    const { element, module, modules } = display(NIGHTS);
    await settle();
    module("bars")?.focus();
    module("bars")?.click();
    press(module("bars")!, "Delete");
    expect(modules()).toEqual(["place", "n"]);
    expect(element.contains(document.activeElement)).toBe(true);
  });

  it("does not take a module away for a Delete typed into one of its inputs", async () => {
    const { element, module, modules } = display("n = nights");
    await settle();
    module("n")?.click();
    press(element.querySelector('.lc-take[data-pin="from"] input')!, "Backspace");
    expect(modules()).toEqual(["n"]);
  });

  it("turns a dial on the board, and marks what ran again, which is only what follows the dial", async () => {
    const { element, module } = display(`${NIGHTS}\nother = nights`);
    await settle();
    const ranOf = (id: string) => [...(module(id)?.classList ?? [])].find((name) => name.startsWith("ran-"));
    expect([ranOf("n"), ranOf("other")]).toEqual(["ran-1", "ran-1"]);
    const select = element.querySelector(".wb-dial select") as HTMLSelectElement;
    select.value = "WU";
    select.dispatchEvent(new Event("change"));
    await settle();
    expect([ranOf("n"), ranOf("other")]).toEqual(["ran-0", "ran-1"]);
    expect(element.querySelector('[data-key^="wire:bars.table:"]')?.classList.contains("flow-0")).toBe(true);
    expect(module("place")?.querySelector(".lc-said")?.textContent).toBe("Dial · Badalona");
  });

  it("lets what flows be seen flowing, all the while, until its pad is pressed, and again once it is pressed again", () => {
    const { element, key } = display(NIGHTS);
    expect(element.classList.contains("flowing")).toBe(true);
    expect(key("flow").getAttribute("aria-pressed")).toBe("true");
    key("flow").click();
    expect(element.classList.contains("flowing")).toBe(false);
    expect(key("flow").getAttribute("aria-pressed")).toBe("false");
    key("flow").click();
    expect(element.classList.contains("flowing")).toBe(true);
  });

  it("rests the flow while the display is off the screen, and no longer watches for it once it is stopped", () => {
    const watching: { seen: (entries: { isIntersecting: boolean }[]) => void; over: boolean }[] = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        private readonly held: (typeof watching)[number];
        constructor(seen: (entries: { isIntersecting: boolean }[]) => void) {
          this.held = { seen, over: false };
          watching.push(this.held);
        }
        observe() {}
        disconnect() {
          this.held.over = true;
        }
      },
    );
    const { console, element, key } = display(NIGHTS);
    watching[0]?.seen([{ isIntersecting: false }]);
    expect(element.classList.contains("flowing")).toBe(false);
    expect(key("flow").getAttribute("aria-pressed")).toBe("true");
    watching[0]?.seen([{ isIntersecting: true }]);
    expect(element.classList.contains("flowing")).toBe(true);
    console.stop();
    expect(watching[0]?.over).toBe(true);
  });

  it("puts an input on the board as a dial, when asked beside it, and says so, still once it has run", async () => {
    const { element, module, modules, status } = display("n = nights from: 2010");
    await settle();
    module("n")?.click();
    (element.querySelector('.lc-take[data-pin="from"] .lc-promote') as HTMLButtonElement).click();
    await settle();
    expect(status()).toBe("On the board now, as a dial: turn it there.");
    expect(modules()).toEqual(["n", "from"]);
    expect(element.querySelector(".wb-dial-name")?.textContent).toBe("from");
    expect(element.querySelector('.lc-take[data-pin="from"] .lc-from')?.textContent).toBe("from");
  });

  it("lights the module a picture of the board comes from while it is pointed at", async () => {
    const { element, module } = display(NIGHTS);
    await settle();
    element.querySelector(".wb-board .bp-card svg")?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(module("bars")?.classList.contains("pointed")).toBe(true);
    element.querySelector(".wb-board")?.dispatchEvent(new Event("pointerleave"));
    expect(module("bars")?.classList.contains("pointed")).toBe(false);
  });

  /**
   * The third task of the study of the blueprints, at the display: find the
   * module that works out the change each decade. Pressing the picture's
   * title chose the number, one conduit short of the trend.
   */
  describe("How is this worked out?, asked under a picture of the board", () => {
    const TRACED = 'place = dial "Station" value: X4\nn = nights place: place\nbars "Nights a year" table: n\nt = trend table: n y: nights\nreadout "Each decade" value: t.per-ten';
    const asked = (element: HTMLElement, picture: string) => element.querySelector<HTMLButtonElement>(`.bp-card[data-key="card:${picture}"] .wb-how`)!;
    const near = (element: HTMLElement) => [...element.querySelectorAll<HTMLElement>(".lc-conduit.near")].map((conduit) => conduit.dataset["key"]?.split(":")[1]).sort();
    const aside = (element: HTMLElement) => [...element.querySelectorAll<HTMLElement>(".lc-module.aside")].map((module) => module.dataset["node"]);

    it("chooses the module that works the figure out, the trend and not the number, lights the conduits the figure stands on while the rest stand back, and says so", async () => {
      const { element, module, status } = display(TRACED);
      await settle();
      asked(element, "readout").click();
      expect(module("t")?.getAttribute("aria-pressed")).toBe("true");
      expect(near(element), "the conduit into the bars not among them").toEqual(["n.place", "readout.value", "t.table"]);
      expect(aside(element)).toEqual(["bars"]);
      expect([...element.querySelectorAll<HTMLElement>(".bp-card.traced")].map((card) => card.dataset["key"])).toEqual(["card:readout"]);
      expect(status()).toBe("Each decade is worked out by Trend, lit with the conduits it stands on.");
    });

    it("lights, while it is pointed at, the module it would choose: the trend for the number, a chart's own for a chart", async () => {
      const { element, module } = display(TRACED);
      await settle();
      const pointed = () => ["t", "readout", "bars"].filter((id) => module(id)?.classList.contains("pointed"));
      asked(element, "readout").dispatchEvent(new Event("pointerover", { bubbles: true }));
      expect(pointed()).toEqual(["t"]);
      asked(element, "bars").dispatchEvent(new Event("pointerover", { bubbles: true }));
      expect(pointed()).toEqual(["bars"]);
    });

    it("chooses a picture's own module where it draws what it shows, a chart from a table", async () => {
      const { element, module, status } = display(TRACED);
      await settle();
      asked(element, "bars").click();
      expect(module("bars")?.getAttribute("aria-pressed")).toBe("true");
      expect([near(element), aside(element)]).toEqual([["bars.table", "n.place"], ["t", "readout"]]);
      expect(status()).toBe("Nights a year is drawn by its own module, lit with the conduits it stands on.");
    });

    it("does nothing where the picture it is asked under is gone, as the button of a board not drawn again yet would ask: what is chosen, lit and said stays", async () => {
      const { element, module, status } = display(TRACED);
      await settle();
      asked(element, "bars").click();
      const how = asked(element, "readout");
      how.dataset["trace"] = "gone";
      how.click();
      expect([module("bars")?.getAttribute("aria-pressed"), aside(element), status()]).toEqual(["true", ["t", "readout"], "Nights a year is drawn by its own module, lit with the conduits it stands on."]);
    });

    /** What the review of the button found: under a number nothing feeds, it said the number was drawn by its own module, which draws nothing. */
    it("says nothing works a picture out yet where what it shows is given nothing, and chooses its own module to be fed, with nothing lit", async () => {
      const { element, module, status } = display('n = nights\nreadout "Each decade"');
      await settle();
      asked(element, "readout").dispatchEvent(new Event("pointerover", { bubbles: true }));
      expect(module("readout")?.classList.contains("pointed"), "pointed at").toBe(true);
      asked(element, "readout").click();
      expect([module("readout")?.getAttribute("aria-pressed"), aside(element), element.querySelector(".bp-card.traced"), status()]).toEqual(["true", [], null, "Nothing works out Each decade yet: feed its module from another."]);
    });

    /**
     * What the review of the button found: Escape let go of what was lit,
     * and the line went on saying it was lit until another module was
     * chosen; and nothing held that the module it chose is brought into
     * view, or that a conduit run lets go of what was lit.
     */
    it("brings the module it chose into view, and says it is lit only while it is: what the line said goes with what was lit, by Escape, or by a conduit run", async () => {
      /** Where what was brought into view stands on the schematic. */
      const brought: string[] = [];
      Element.prototype.scrollIntoView = function (this: Element) {
        brought.push(`${(this as HTMLElement).style.left} ${(this as HTMLElement).style.top}`);
      };
      try {
        const { element, module, status } = display(TRACED);
        await settle();
        asked(element, "readout").click();
        expect(brought, "the trend, brought into view where it stands").toContain(`${module("t")?.style.left} ${module("t")?.style.top}`);
        press(module("t")!, "Escape");
        expect([module("t")?.getAttribute("aria-pressed"), aside(element), status()], "Escape").toEqual(["false", [], "Press a module to ask what it takes and gives. Drag the port at its end onto another module to feed it."]);
        asked(element, "readout").click();
        element.querySelector<HTMLButtonElement>(".lc-give .lc-feed")!.click();
        expect([aside(element), near(element), element.querySelector(".bp-card.traced"), status()], "a conduit run from it").toEqual([[], ["readout.value", "t.table"], null, "Press the module it should feed: those that can take it are lit. Escape, or Feed again, lets it go."]);
        element.querySelector<HTMLButtonElement>(".lc-give .lc-feed")!.click();
        expect([aside(element), status()], "the conduit let go: not lit again, nor said").toEqual([[], "Press a module to ask what it takes and gives. Drag the port at its end onto another module to feed it."]);
      } finally {
        delete (Element.prototype as Partial<Element>).scrollIntoView;
      }
    });

    it("lets go of what it lit once another module is chosen, and lights then only what touches it, as the display does", async () => {
      const { element, module } = display(TRACED);
      await settle();
      asked(element, "readout").click();
      module("n")?.click();
      expect([near(element), aside(element), element.querySelector(".bp-card.traced")]).toEqual([["bars.table", "n.place", "t.table"], [], null]);
      asked(element, "readout").click();
      module("t")?.click();
      expect(aside(element), "the module it chose, pressed again, lets it go too").toEqual([]);
    });
  });

  const MANY = [anExample("n = nights", "Hot nights", "The nights alone."), anExample("m = nights\nbars table: m", "Bars"), anExample("x = nights", "Last")];

  it("opens another of the page's examples from the list, and leafs through them round and round", () => {
    const { element, key, modules, opened } = display(MANY);
    key("examples").click();
    expect([...element.querySelectorAll(".wb-examples li strong")].map((title) => title.textContent)).toEqual(["Hot nights", "Bars", "Last"]);
    (element.querySelectorAll(".wb-examples li button")[1] as HTMLButtonElement).click();
    expect(modules()).toEqual(["m", "bars"]);
    expect(element.querySelector(".lc-title")?.textContent).toBe("Bars");
    expect(element.querySelector(".lc-count")?.textContent).toBe("Blueprint 2 of 3");
    expect(element.querySelector(".wb-examples")).toBeNull();
    (element.querySelector(".lc-flip-on") as HTMLButtonElement).click();
    (element.querySelector(".lc-flip-on") as HTMLButtonElement).click();
    expect(modules()).toEqual(["n"]);
    (element.querySelector(".lc-flip-back") as HTMLButtonElement).click();
    expect(modules()).toEqual(["x"]);
    expect(opened.map((example) => example.title)).toEqual(["Bars", "Last", "Hot nights", "Last"]);
  });

  it("brings a panel it opens over the decks whole into view, the page's blueprints, the text or the help, which open at the top of the decks, on a phone a long way down the window: and nothing when it puts one away", () => {
    const brought: (string | null)[] = [];
    Element.prototype.scrollIntoView = function (this: Element, how?: boolean | ScrollIntoViewOptions) {
      brought.push(typeof how === "object" && how.block === "nearest" && this.getAttribute("role") === "dialog" ? this.getAttribute("aria-label") : this.className);
    };
    try {
      const { key } = display(MANY);
      key("examples").click();
      key("text").click();
      key("help").click();
      key("help").click();
      expect(brought).toEqual(["Blueprints to open here", "The blueprint as text", "How this display is worked"]);
    } finally {
      delete (Element.prototype as Partial<Element>).scrollIntoView;
    }
  });

  it("offers no list and no leafing where the page writes one blueprint, until the reader begins one of their own: then both, which are leafed through, the page's first, until it is thrown away", async () => {
    const { element, key } = display([anExample("n = nights", "Nights")]);
    const offered = () => [key("examples").hidden, ...[...element.querySelectorAll<HTMLElement>(".lc-flip")].map((flip) => flip.hidden), element.querySelector(".lc-count")?.textContent];
    expect(offered()).toEqual([true, true, true, "Blueprint"]);
    key("full").click();
    key("new").click();
    [...element.querySelectorAll<HTMLButtonElement>(".wb-new li button")].find((button) => button.querySelector("strong")?.textContent === "Nights")!.click();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect([...offered(), key("examples").querySelector(".lc-key-code")?.textContent]).toEqual([false, false, false, "Blueprint 2 of 2", "02-02"]);
    element.querySelector<HTMLButtonElement>(".lc-flip-on")?.click();
    expect([element.querySelector(".lc-title")?.textContent, element.querySelector(".lc-count")?.textContent], "round to the page's first").toEqual(["Nights", "Blueprint 1 of 2"]);
    element.querySelector<HTMLButtonElement>(".lc-flip-back")?.click();
    expect([element.querySelector(".lc-title")?.textContent, element.querySelector(".lc-about")?.textContent]).toEqual(["Nights 2", "Yours, begun from Nights."]);
    key("examples").click();
    element.querySelector<HTMLButtonElement>(".wb-yours .wb-throw")?.click();
    element.querySelector<HTMLButtonElement>(".wb-yours .wb-throw-yes")?.click();
    expect([element.querySelector(".lc-title")?.textContent, ...offered()], "thrown away").toEqual(["Nights", true, true, true, "Blueprint"]);
  });

  it("starts where a link or the address says, and as the reader left it, and goes back to the page's own with Reset", async () => {
    const [, bars] = MANY;
    const { modules, status, key, kept } = display(MANY, { start: { example: bars!, text: "m = nights", said: "Opened as a link carried it." } });
    expect(modules()).toEqual(["m"]);
    expect(status()).toBe("Opened as a link carried it.");
    key("reset").click();
    expect(modules()).toEqual(["m", "bars"]);
    expect(kept.at(-1)).toBeNull();
    expect(key("reset").disabled).toBe(true);
    const left = display(MANY, {}, { "Hot nights": "n = nights\nbars table: n" });
    expect(left.modules()).toEqual(["n", "bars"]);
    expect(left.status()).toContain("As you left it");
  });

  it("shows a blueprint an agent wrote as an edit, which Undo takes back", () => {
    const { console, modules, key, status } = display("n = nights");
    console.ask("x = nights\nbars table: x");
    expect(modules()).toEqual(["x", "bars"]);
    expect(status()).toBe("Written by an agent. Undo, or Reset, goes back.");
    key("undo").click();
    expect(modules()).toEqual(["n"]);
  });

  it("adds a module of any kind from the menu, chosen once it is there: what it needs is run to it by hand", () => {
    const { element, key, modules, module } = display("n = nights");
    key("add").click();
    const offered = [...element.querySelectorAll<HTMLElement>(".wb-menu [role=option]")].map((item) => item.dataset["kind"]);
    expect(offered).toEqual(expect.arrayContaining(["nights", "your-data", "note", "bars", "dial"]));
    element.querySelector<HTMLElement>('.wb-menu [data-kind="bars"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(modules()).toEqual(["n", "bars"]);
    expect(module("bars")?.getAttribute("aria-pressed")).toBe("true");
  });

  it("says, of a module added on its own, what it was, and where what it reads is to be chosen: on a phone the list stood a screen below, under the line still saying how to begin", () => {
    const added = (on: ReturnType<typeof display>, kind: string) => {
      on.key("add").click();
      on.element.querySelector<HTMLElement>(`.wb-menu [data-kind="${kind}"]`)?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      // Let go of, so that what is added next is added on its own too, not after it.
      on.element.querySelector<HTMLElement>(".lc-schematic")?.click();
      return on.status();
    };
    const nights = display("n = nights");
    expect(added(nights, "keep")).toBe("Keep rows added: choose where it reads its table from in the list below.");
    expect(added(nights, "join")).toBe("Join added: choose where it reads its left and right from in the lists below.");
    expect(added(nights, "nights")).toBe("Nights added.");
    expect(added(nights, "readout"), "what a hand writes, left empty, is written in its field").toBe("Number added.");
    expect(added(display("n = nights\nk = keep table: n"), "keep"), "beside another whose table is fed").toBe("Keep rows added: choose where it reads its table from in the list below.");
    expect(added(display(""), "bars"), "nothing to choose from").toBe("Bars added: no module here gives it a table yet.");
  });

  it("brings the list a module added on its own reads from into view, and again once the module has run, since what it says then, above the list, moves the list down: and never after", async () => {
    const brought: Element[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      brought.push(this);
    };
    try {
      const { element, key } = display("n = nights");
      const list = () => element.querySelector('.lc-take[data-pin="table"] select');
      const listBrought = () => brought.splice(0).filter((one) => one === list()).length;
      key("add").click();
      element.querySelector<HTMLElement>('.wb-menu [data-kind="keep"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      expect(listBrought(), "added").toBe(1);
      await settle();
      expect(listBrought(), "run").toBe(1);
      const column = element.querySelector<HTMLSelectElement>('.lc-take[data-pin="column"] select')!;
      column.selectedIndex = 1;
      column.dispatchEvent(new Event("change"));
      await settle();
      expect(listBrought(), "run again").toBe(0);
      key("add").click();
      element.querySelector<HTMLElement>('.wb-menu [data-kind="nights"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await settle();
      expect(brought.some((one) => one.matches("select")), "a module that reads nothing").toBe(false);
    } finally {
      delete (Element.prototype as Partial<Element>).scrollIntoView;
    }
  });

  it("finds a kind in ADD's menu by the word a reader looks for it by, as the canvas's menu does: filter, for Keep rows", () => {
    const { element, key, modules } = display("n = nights");
    key("add").click();
    const search = element.querySelector(".wb-menu input") as HTMLInputElement;
    search.value = "filter";
    search.dispatchEvent(new Event("input"));
    expect(element.querySelector(".wb-menu [role=option]")?.getAttribute("data-kind")).toBe("keep");
    press(search, "Enter");
    expect(modules()).toEqual(["n", "keep"]);
  });

  it("shows the blueprint as text, and is the blueprint written there once it is applied", () => {
    const { element, key, modules } = display("n = nights\nbars table: n");
    key("text").click();
    const area = element.querySelector(".wb-text-area") as HTMLTextAreaElement;
    expect(area.value).toBe("n = nights\nbars = bars table: n");
    area.value = "n = nights\nt = trend table: n\nreadout value: t";
    (element.querySelector(".wb-apply") as HTMLButtonElement).click();
    expect(modules()).toEqual(["n", "t", "readout"]);
  });

  /** What the review of the blueprints' words found: the display's text said One node a line, and what it could not read, wired from a node, where the rest of the display says modules and conduits. */
  it("says how its text is written, and what of it cannot be read, in its own words, modules and conduits, as its help does", () => {
    const { element, key } = display("n = nights\nbars table: n");
    key("text").click();
    const area = element.querySelector(".wb-text-area") as HTMLTextAreaElement;
    area.value = "n = nights\nbars = bars table: nowhere\n9x = nights";
    area.dispatchEvent(new Event("input"));
    const said = element.querySelector(".wb-text")?.textContent ?? "";
    expect(said).toContain("One module a line");
    expect(said).toContain("is a conduit from it");
    expect([...element.querySelectorAll(".wb-problems li")].map((line) => line.textContent)).toEqual([
      "line 2: table takes a table, fed from a module: nowhere names none",
      "line 3: 9x cannot name a module: a name is letters, digits and dashes",
    ]);
    expect(said).not.toMatch(/\bnodes?\b|\bwire/);
  });

  it("copies a link to the blueprint as it is now", async () => {
    const { key, copied, status } = display("n = nights from: 2010");
    key("link").click();
    await settle();
    expect(copied).toEqual(["link:n = nights from: 2010"]);
    expect(status()).toContain("is copied");
  });

  it("takes the whole window when asked, as a dialog named after the blueprint, its way back to the page its first pad, and gives it back with Escape, the keyboard on the pad that took it", async () => {
    const { element, key } = display([anExample("n = nights", "Hot nights")]);
    const shown = () => [...element.querySelectorAll<HTMLButtonElement>(".lc-side .lc-key")].filter((pad) => !pad.hidden).map((pad) => pad.lastChild?.textContent);
    key("full").focus();
    key("full").click();
    expect([element.classList.contains("full"), element.getAttribute("role"), element.getAttribute("aria-label"), document.title, document.body.classList.contains("focus-mode")]).toEqual([true, "dialog", "Hot nights", "Editing: Hot nights", true]);
    expect(shown()[0]).toBe("← Back to the page");
    expect(shown()).not.toContain("Full display");
    const back = travelled();
    press(element, "Escape");
    await back;
    expect([element.classList.contains("full"), document.body.classList.contains("focus-mode"), document.activeElement === key("full"), key("back").hidden]).toEqual([false, false, true, true]);
  });

  it("lets go of one thing at a time on Escape — the help, a conduit asked for, the keyboard in a field, the module chosen — and gives the page back only on the Escape after", async () => {
    const { element, key, module } = display("n = nights\nbars");
    await settle();
    key("full").click();
    module("n")?.click();
    (element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement).click();
    key("help").click();
    const field = element.querySelector<HTMLInputElement>('.lc-take[data-pin="from"] input')!;
    field.focus();
    const held = () => [element.querySelector(".lc-help") !== null, element.querySelector(".lc-world")?.classList.contains("joining"), document.activeElement === field, module("n")?.getAttribute("aria-pressed") === "true", element.classList.contains("full")];
    expect(held(), "all of it").toEqual([true, true, true, true, true]);
    press(field, "Escape");
    expect(held(), "the help").toEqual([false, true, true, true, true]);
    press(field, "Escape");
    expect(held(), "the conduit").toEqual([false, false, true, true, true]);
    press(field, "Escape");
    expect([...held(), document.activeElement === element.querySelector(".lc-schematic")], "the field").toEqual([false, false, false, true, true, true]);
    press(document.activeElement!, "Escape");
    expect(held(), "the module").toEqual([false, false, false, false, true]);
    const back = travelled();
    press(document.activeElement!, "Escape");
    await back;
    expect(held(), "the whole window").toEqual([false, false, false, false, false]);
  });

  it("gives the page back on Escape from a reader's own table, the keyboard in it, as from any field of the module asked: the keyboard first, then the module, then the window", async () => {
    const { element, key, module } = display('y = your-data "Your numbers"\nbars table: y');
    await settle();
    key("full").click();
    module("y")?.click();
    const box = element.querySelector<HTMLTextAreaElement>(".lc-query textarea")!;
    box.focus();
    const held = () => [document.activeElement === box, module("y")?.getAttribute("aria-pressed") === "true", element.classList.contains("full")];
    press(box, "Escape");
    expect([...held(), document.activeElement === element.querySelector(".lc-schematic")], "the keyboard").toEqual([false, true, true, true]);
    press(document.activeElement!, "Escape");
    expect(held(), "the module").toEqual([false, false, true]);
    const back = travelled();
    press(document.activeElement!, "Escape");
    await back;
    expect(held(), "the whole window").toEqual([false, false, false]);
  });

  it("says what was done, and what a hand is to do next, at the top of the work, before the schematic and the module asked, where a finger works on a phone, and not after the board: whole where the pointer rests, where the line is cut", async () => {
    const { element, module, status } = display("n = nights\nbars table: n");
    await settle();
    const line = element.querySelector<HTMLElement>(".lc-status")!;
    const work = line.parentElement!;
    const before = (one: Element, other: Element) => (one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    expect([work.contains(element.querySelector(".lc-schematic")), work.contains(element.querySelector(".lc-query")), work.contains(element.querySelector(".lc-readings"))]).toEqual([true, true, false]);
    expect([before(line, element.querySelector(".lc-schematic")!), before(line, element.querySelector(".lc-query")!), before(work, element.querySelector(".lc-readings")!)]).toEqual([true, true, true]);
    module("n")?.click();
    (element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement).click();
    expect([status(), line.title]).toEqual(["Press the module it should feed: those that can take it are lit. Escape, or Feed again, lets it go.", "Press the module it should feed: those that can take it are lit. Escape, or Feed again, lets it go."]);
  });

  it("shows the whole of the line at the top once it is pressed, where a phone's three lines cut it and a finger has no pointer to rest on it, until it is pressed again or says something else", async () => {
    const { element, module } = display("n = nights\nbars table: n");
    await settle();
    const line = element.querySelector<HTMLElement>(".lc-status")!;
    const whole = () => line.classList.contains("whole");
    line.click();
    expect(whole(), "pressed").toBe(true);
    await settle();
    module("bars")?.click();
    expect(whole(), "the same words said again, as the display is drawn again").toBe(true);
    line.click();
    expect(whole(), "pressed again").toBe(false);
    line.click();
    element.querySelector<HTMLButtonElement>(".lc-remove")?.click();
    expect(whole(), "something else said").toBe(false);
  });

  it("leaves the keyboard on a dial of the board on Escape, the schematic maybe a screen away: in the page Escape there lets go of nothing; on the whole window it goes on to the module chosen, and then the window", async () => {
    const { element, key, module } = display(NIGHTS);
    await settle();
    module("n")?.click();
    const dial = element.querySelector<HTMLElement>(".lc-readings select, .lc-readings input")!;
    dial.focus();
    press(dial, "Escape");
    expect([document.activeElement === dial, module("n")?.getAttribute("aria-pressed")], "in the page").toEqual([true, "true"]);
    key("full").click();
    dial.focus();
    press(dial, "Escape");
    expect([document.activeElement === dial, module("n")?.getAttribute("aria-pressed"), element.classList.contains("full")], "on the whole window, the module let go of").toEqual([true, "false", true]);
    const back = travelled();
    press(dial, "Escape");
    await back;
    expect(element.classList.contains("full"), "the window given back").toBe(false);
  });

  it("closes a menu open on an Escape heard anywhere on the display, and only the menu: the module chosen is still chosen, the window still the display's", async () => {
    const { element, key, module } = display("n = nights\nbars");
    await settle();
    key("full").click();
    module("n")?.click();
    key("add").click();
    expect(element.querySelector(".wb-menu"), "the menu open").not.toBeNull();
    press(element, "Escape");
    expect([element.querySelector(".wb-menu"), module("n")?.getAttribute("aria-pressed"), element.classList.contains("full")]).toEqual([null, "true", true]);
  });

  it("puts away what was opened on the whole window to work there as the browser's Back gives the page back — the menu, the help, a conduit being run — and keeps the module chosen", async () => {
    const { element, key, module } = display("n = nights\nbars");
    await settle();
    const leftAfter = async (open: () => void) => {
      key("full").click();
      open();
      const back = travelled();
      window.history.back();
      await back;
      return element.classList.contains("full");
    };
    expect(await leftAfter(() => key("add").click()), "left").toBe(false);
    expect(element.querySelector(".wb-menu"), "the menu").toBeNull();
    await leftAfter(() => key("help").click());
    expect(element.querySelector(".lc-help"), "the help").toBeNull();
    await leftAfter(() => {
      module("n")?.click();
      (element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement).click();
    });
    expect([element.querySelector(".lc-world")?.classList.contains("joining"), module("n")?.getAttribute("aria-pressed")], "the conduit let go of, the module still chosen").toEqual([false, "true"]);
  });

  it("wakes the blueprint as it takes the whole window, though it never came near the screen", async () => {
    const console = new LcarsConsole({ kit: aKit, files: new FilesInBrowser(async () => ""), examples: [anExample(NIGHTS)], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
    made.push(console);
    document.body.replaceChildren(console.element);
    await settle();
    expect([...console.element.querySelectorAll(".lc-lights i")].map((light) => light.className), "asleep").toEqual(["idle", "idle", "idle"]);
    console.element.querySelector<HTMLButtonElement>(".lc-key-full")?.click();
    await settle();
    expect([...console.element.querySelectorAll(".lc-lights i")].map((light) => light.className)).toEqual(["done", "done", "done"]);
  });

  it("says how it is worked, where the pads are, and how the whole window is taken and given back, and, among the keys, that Escape gives it back last; and puts it away when asked again", () => {
    const { element, key } = display("n = nights");
    key("help").click();
    expect(element.querySelector(".lc-help")?.textContent).toContain("Press a module");
    expect(element.querySelector(".lc-help ul")?.textContent).toMatch(/Full display.*← Back to the page, or the browser's Back, gives the page back, where you were/);
    expect(element.querySelector(".lc-help .wb-help-keys + ul")?.textContent).toMatch(/Escape.*then the browser's full screen ⤢ took, and last the whole window/);
    key("help").click();
    expect(element.querySelector(".lc-help")).toBeNull();
  });

  /** What the study of the blueprints found of the canvas's help, which the display's kept after the canvas's was put in order: its first lines taught the keys, to a reader who came to read a picture and turn a dial. */
  it("says in its help first how a blueprint is read and changed — a dial turned, how a picture is worked out, a module pressed, what comes next, Add, Undo, New — and the keys last, apart, under their name, which no line before them names", () => {
    const { element, key } = display("n = nights");
    key("help").click();
    const help = element.querySelector(".lc-help")!;
    const [lines, keys] = [...help.querySelectorAll("ul")];
    const pressed = (list: Element | undefined) => [...(list?.querySelectorAll("li") ?? [])].map((line) => line.querySelector("strong")?.textContent);
    expect(pressed(lines).slice(0, 7)).toEqual(["Turn a dial on the board", "How is this worked out?", "Press a module", "Next", "Add", "Undo", "New"]);
    const naming = /Ctrl|⌘|Shift|\bAlt\b|space bar|Escape|Delete|Backspace|\bTab\b|\barrows?\b|[↑↓]/i;
    expect([...(lines?.querySelectorAll("li") ?? [])].filter((line) => naming.test(line.textContent ?? "")).map((line) => line.querySelector("strong")?.textContent), "a line before the keys that names one").toEqual([]);
    expect([help.querySelector(".wb-help-keys")?.textContent, pressed(keys)]).toEqual(["Keys", ["Delete, or Backspace,", "Ctrl+Z", "Alt and ↓, or ↑,", "Escape"]]);
  });

  /**
   * What the review of the canvas's panels found at the display: its menu of
   * kinds opened under a panel open over the decks, out of sight and dimmed
   * by it, holding the keyboard, as a pad pressed with the keyboard, or the
   * text, which a press elsewhere leaves open, left it; and so did a
   * question.
   */
  it("opens one thing at a time over the decks: the menu of kinds, or a question, puts away the panel open, the text kept as it was typed, and a panel the menu", async () => {
    const { element, key, module } = display("a = nights\njoin");
    await settle();
    const open = () => [...element.querySelectorAll(".wb-examples, .wb-text, .lc-help, .wb-menu, .lc-choice")].map((one) => one.classList[0]);
    key("help").click();
    key("add").click();
    expect([open(), key("help").getAttribute("aria-expanded")], "the help, for the menu").toEqual([["wb-menu"], "false"]);
    key("text").click();
    expect([open(), key("text").getAttribute("aria-expanded")], "the menu, for the text").toEqual([["wb-text"], "true"]);
    const area = () => element.querySelector(".wb-text-area") as HTMLTextAreaElement;
    area().value = "a = nights\njoin\nbars";
    area().dispatchEvent(new Event("input"));
    key("add").click();
    expect([open(), key("text").getAttribute("aria-expanded")], "the text, for the menu").toEqual([["wb-menu"], "false"]);
    key("add").click();
    expect(open(), "the menu, at its pad pressed again").toEqual([]);
    key("text").click();
    expect(area().value, "what was typed, kept").toBe("a = nights\njoin\nbars");
    module("a")?.click();
    (element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement).click();
    module("join")?.click();
    expect([open(), key("text").getAttribute("aria-expanded")], "the text, for a question").toEqual([["lc-choice"], "false"]);
    key("help").click();
    expect(open(), "the question, for the help").toEqual(["lc-help"]);
  });

  it("says on the pad of each panel whether it is open, puts the panel away at a press elsewhere, but for the text, and at its own pad pressed again, a press and its click", () => {
    const { element, key } = display([anExample("n = nights", "Hot nights"), anExample("m = nights\nbars table: m", "Bars")]);
    key("full").click();
    const said = () => ["examples", "new", "text", "help"].map((name) => key(name).getAttribute("aria-expanded"));
    const open = () => element.querySelector(".wb-examples, .wb-text, .lc-help")?.className ?? null;
    const pressed = (target: Element) => {
      point(target, "pointerdown");
      point(target, "pointerup");
      (target as HTMLElement).click();
    };
    expect(said(), "none open").toEqual(["false", "false", "false", "false"]);
    pressed(key("help"));
    expect([said(), open()], "the help").toEqual([["false", "false", "false", "true"], "lc-help"]);
    pressed(key("help"));
    expect([said(), open()], "the help, its pad pressed again").toEqual([["false", "false", "false", "false"], null]);
    pressed(key("examples"));
    point(element.querySelector(".lc-schematic")!, "pointerdown");
    expect([said(), open()], "the examples, at a press on the schematic").toEqual([["false", "false", "false", "false"], null]);
    pressed(key("text"));
    point(element.querySelector(".lc-schematic")!, "pointerdown");
    expect([said(), open()], "the text, at a press on the schematic, which is a look at what it says").toEqual([["false", "false", "true", "false"], "wb-text"]);
  });

  /** What the review of the display's pads found: Add pressed again by a hand put its menu away as the press began, and opened it again at its click, where the keyboard's put it away; and the menu searched for a node, the canvas's word. */
  it("says on Add whether its menu of kinds is open, and puts the menu away at Add pressed again, a press and its click, as at a press elsewhere; the menu in the display's words", () => {
    const { element, key } = display("n = nights");
    const pressed = (target: Element) => {
      point(target, "pointerdown");
      point(target, "pointerup");
      (target as HTMLElement).click();
    };
    const menu = () => element.querySelector(".wb-menu");
    expect([key("add").getAttribute("aria-haspopup"), key("add").getAttribute("aria-expanded")], "closed").toEqual(["dialog", "false"]);
    pressed(key("add"));
    expect([menu() !== null, key("add").getAttribute("aria-expanded")], "open").toEqual([true, "true"]);
    expect([menu()?.getAttribute("aria-label"), element.querySelector<HTMLInputElement>(".wb-menu input")?.placeholder], "its words").toEqual(["Add a module", "Search for a module…"]);
    pressed(key("add"));
    expect([menu(), key("add").getAttribute("aria-expanded")], "Add pressed again").toEqual([null, "false"]);
    pressed(key("add"));
    point(element.querySelector(".lc-schematic")!, "pointerdown");
    expect([menu(), key("add").getAttribute("aria-expanded")], "a press elsewhere").toEqual([null, "false"]);
  });

  it("keeps the board the build wrote until the blueprint has run here", async () => {
    const { element } = display(NIGHTS, { stillBoard: '<figure class="bp-card"><figcaption>From the build</figcaption></figure>' });
    expect(element.querySelector(".wb-board figcaption")?.textContent).toBe("From the build");
    await settle();
    expect(element.querySelector(".wb-board figcaption")?.textContent).toBe("Nights a year");
  });

  it("runs nothing more once it is stopped, and gives the window back", async () => {
    const { console, element, key, module } = display("n = nights");
    key("full").click();
    console.stop();
    expect([document.body.classList.contains("focus-mode"), element.classList.contains("full")]).toEqual([false, false]);
    await settle();
    expect(module("n")?.classList.contains("idle")).toBe(true);
    expect(element.querySelector(".lc-lights i")?.className).toBe("idle");
  });
});

describe("a conduit run by hand on the display of a starship", () => {
  const out = (module: Element | null | undefined) => module?.querySelector(".lc-outs .lc-tab") as HTMLElement;
  const keys = (element: Element) => [...element.querySelectorAll<HTMLElement>(".lc-conduit")].map((conduit) => conduit.dataset["key"]);

  it("is run from a module's port to the module it is let go on, into the input that takes it, and that module is chosen", async () => {
    const { element, module, kept, status } = display("n = nights\nbars");
    await settle();
    drag(out(module("n")), module("bars")!);
    expect(keys(element)).toEqual(["wire:bars.table:n.table"]);
    expect(kept.at(-1)).toBe("n = nights\nbars table: n");
    expect(module("bars")?.getAttribute("aria-pressed")).toBe("true");
    expect(status()).toBe("Nights now feeds Bars, which draws on the board.");
    expect(element.querySelector(".lc-world")?.classList.contains("joining")).toBe(false);
  });

  it("lights what could take it while it is run, draws it out to the hand, and says what letting go there would do", async () => {
    const { element, module, status } = display("n = nights\nbars\nreadout");
    await settle();
    point(out(module("n")), "pointerdown");
    expect(element.querySelector(".lc-world")?.classList.contains("joining")).toBe(false);
    point(module("bars")!, "pointermove", 300, 20);
    expect(element.querySelector(".lc-world")?.classList.contains("joining")).toBe(true);
    expect([module("n")?.classList.contains("feeds"), module("bars")?.classList.contains("takes"), module("bars")?.classList.contains("over"), module("readout")?.classList.contains("takes")]).toEqual([true, true, true, false]);
    expect(element.querySelector(".lc-rubber")?.getAttribute("d")).toMatch(/L300 20$/);
    expect(status()).toBe("Let go to feed table of Bars.");
    point(module("readout")!, "pointermove", 300, 90);
    expect(status()).toBe("Not there: a table cannot go into value, which takes a number.");
    point(element.querySelector(".lc-schematic")!, "pointermove", 500, 200);
    expect(status()).toBe("Let go on a module that is lit to feed it, or where nothing stands for what could come next.");
    point(module("readout")!, "pointerup", 300, 90);
    expect(keys(element)).toEqual([]);
    expect(status()).toBe("Not wired: a table cannot go into value, which takes a number.");
    expect(element.querySelector(".lc-world")?.classList.contains("joining")).toBe(false);
    expect(element.querySelector(".lc-rubber")).toBeNull();
  });

  it("asks which input, where the module it is let go on has several that could take it, and feeds the one answered", async () => {
    const { element, module, key } = display("a = nights\njoin");
    await settle();
    drag(out(module("a")), module("join")!);
    const pads = () => [...element.querySelectorAll<HTMLButtonElement>(".lc-choice button")];
    expect(element.querySelector(".lc-choice p")?.textContent).toBe("Which input of Join does Nights feed?");
    expect(pads().map((pad) => pad.textContent)).toEqual(["leftnothing feeds it yet", "rightnothing feeds it yet"]);
    expect(keys(element)).toEqual([]);
    pads()[1]?.click();
    expect(keys(element)).toEqual(["wire:join.right:a.table"]);
    expect(element.querySelector(".lc-choice")).toBeNull();
    // Run again, it feeds the one input it does not feed already, without asking.
    key("undo").click();
    key("redo").click();
    drag(out(module("a")), module("join")!);
    expect(element.querySelector(".lc-choice")).toBeNull();
    expect(keys(element)).toEqual(["wire:join.right:a.table", "wire:join.left:a.table"]);
  });

  it("says what feeds an input already, where an answer would take its place, and changes nothing when the question is put away", async () => {
    const { element, module } = display("a = nights\nb = nights\njoin left: a right: a");
    await settle();
    drag(out(module("b")), module("join")!);
    const pads = [...element.querySelectorAll<HTMLButtonElement>(".lc-choice button")];
    expect(pads.map((pad) => pad.textContent)).toEqual(["leftin place of Nights", "rightin place of Nights"]);
    press(pads[0]!, "Escape");
    expect(element.querySelector(".lc-choice")).toBeNull();
    expect(keys(element)).toEqual(["wire:join.left:a.table", "wire:join.right:a.table"]);
  });

  it("feeds the very input the hand lets go on: a port, in place of what fed it, or a line written under the module", async () => {
    const { element, module, kept } = display("a = nights\nb = nights\njoin left: a\nj = join");
    await settle();
    drag(out(module("b")), module("join")!.querySelector('.lc-ins [data-pin="left"]')!);
    expect(keys(element)).toEqual(["wire:join.left:b.table"]);
    drag(out(module("a")), module("j")!.querySelector('.lc-row[data-pin="right"]')!);
    expect(keys(element)).toEqual(["wire:join.left:b.table", "wire:j.right:a.table"]);
    expect(kept.at(-1)).toBe("a = nights\nb = nights\njoin left: b\nj = join right: a");
  });

  it("is lifted off the input it feeds by its port there: let go on another module, it feeds that one instead, in one step", async () => {
    const { element, module, key, status } = display("n = nights\nbars table: n\nshow-table");
    await settle();
    const fed = () => module("bars")?.querySelector('.lc-ins [data-pin="table"]') as HTMLElement;
    point(fed(), "pointerdown");
    point(module("show-table")!, "pointermove", 300, 90);
    expect(element.querySelector('[data-key="wire:bars.table:n.table"]')?.classList.contains("lifted")).toBe(true);
    expect([module("n")?.classList.contains("feeds"), module("bars")?.classList.contains("takes")]).toEqual([true, true]);
    point(module("show-table")!, "pointerup", 300, 90);
    expect(keys(element)).toEqual(["wire:show-table.table:n.table"]);
    expect(status()).toBe("Nights now feeds Table, which draws on the board.");
    key("undo").click();
    expect(keys(element)).toEqual(["wire:bars.table:n.table"]);
  });

  it("is named by Undo in the display's own words, run or taken out, by a hand, from a list or by a pad: what Undo would take back", async () => {
    const { element, module, key } = display(NIGHTS);
    await settle();
    const undo = () => key("undo").title;
    const fed = () => module("bars")?.querySelector('.lc-ins [data-pin="table"]') as HTMLElement;
    drag(fed(), element.querySelector(".lc-schematic")!);
    expect(undo(), "lifted, and let go where nothing stands").toBe("Undo: conduit into table of Nights a year taken out (Ctrl+Z)");
    drag(out(module("n")), module("bars")!);
    expect(undo(), "run by a hand").toBe("Undo: Nights feeds table of Nights a year (Ctrl+Z)");
    drag(fed(), element.querySelector(".lc-schematic")!);
    // The press a browser sends where a drag ended is not one; the next is.
    await settle();
    module("bars")?.click();
    const list = element.querySelector<HTMLSelectElement>('.lc-take[data-pin="table"] select')!;
    list.selectedIndex = [...list.options].findIndex((option) => option.textContent === "Nights");
    list.dispatchEvent(new Event("change"));
    expect(undo(), "chosen from its list").toBe("Undo: Nights feeds table of Nights a year (Ctrl+Z)");
    module("n")?.click();
    (element.querySelector('.lc-take[data-pin="place"] .lc-cut') as HTMLButtonElement).click();
    expect(undo(), "its pad").toBe("Undo: conduit into place of Nights taken out (Ctrl+Z)");
    key("undo").click();
    expect(key("redo").title, "and Redo, what it would do again").toBe("Redo: conduit into place of Nights taken out (Ctrl+Shift+Z)");
  });

  it("is taken out when it is lifted and let go where nothing stands, and left as it was when let go where it was", async () => {
    const { element, module, status } = display("n = nights\nbars table: n");
    await settle();
    const fed = () => module("bars")?.querySelector('.lc-ins [data-pin="table"]') as HTMLElement;
    drag(fed(), module("bars")!);
    expect(keys(element)).toEqual(["wire:bars.table:n.table"]);
    drag(fed(), element.querySelector(".lc-schematic")!);
    expect(keys(element)).toEqual([]);
    expect(status()).toBe("Conduit taken out. Undo brings it back.");
  });

  it("feeds what is taken from the menu from the port it was run from, where it is let go on nothing, whatever module is chosen", async () => {
    const { element, module } = display("n = nights\nbars table: n\nm = nights from: 2001\ntrend table: m y: nights");
    await settle();
    module("m")?.click();
    drag(out(module("n")), element.querySelector(".lc-schematic")!);
    element.querySelector<HTMLElement>('.wb-menu [data-kind="keep"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(keys(element)).toEqual(expect.arrayContaining(["wire:keep.table:n.table", "wire:bars.table:n.table", "wire:trend.table:m.table"]));
  });

  it("offers what could take it where it is let go on nothing, and adds the one chosen already fed, as one step", async () => {
    const { element, module, modules, key, status } = display("n = nights");
    await settle();
    drag(out(module("n")), element.querySelector(".lc-schematic")!);
    const offered = [...element.querySelectorAll<HTMLElement>(".wb-menu [role=option]")].map((item) => item.dataset["kind"]);
    expect(offered).toEqual(expect.arrayContaining(["bars", "keep"]));
    expect(offered).not.toContain("nights");
    element.querySelector<HTMLElement>('.wb-menu [data-kind="bars"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(modules()).toEqual(["n", "bars"]);
    expect(keys(element)).toEqual(["wire:bars.table:n.table"]);
    expect(module("bars")?.getAttribute("aria-pressed")).toBe("true");
    expect(status(), "fed already, with nothing left to choose").toBe("Bars added.");
    key("undo").click();
    expect([modules(), keys(element)]).toEqual([["n"], []]);
  });

  it("leaves a press that goes nowhere a press, and does not take the press that ends a drag for one", async () => {
    const { element, module } = display("n = nights\nbars");
    await settle();
    point(out(module("n")), "pointerdown");
    point(out(module("n")), "pointerup");
    module("n")?.click();
    expect(module("n")?.getAttribute("aria-pressed")).toBe("true");
    drag(out(module("n")), module("bars")!);
    // A browser sends a click where a drag ends, to whatever holds both ends of it.
    element.querySelector<HTMLElement>(".lc-schematic")?.click();
    expect(module("bars")?.getAttribute("aria-pressed")).toBe("true");
  });

  it("is run pad by pad too: Feed beside an output, then the module pressed; Escape, or Feed again, lets it go", async () => {
    const { element, module, status } = display("n = nights\nbars");
    await settle();
    module("n")?.click();
    const feed = () => element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement;
    const joining = () => element.querySelector(".lc-world")?.classList.contains("joining");
    feed().click();
    expect([joining(), feed().getAttribute("aria-pressed"), module("bars")?.classList.contains("takes")]).toEqual([true, "true", true]);
    expect(status()).toBe("Press the module it should feed: those that can take it are lit. Escape, or Feed again, lets it go.");
    expect(element.querySelector(".lc-rubber")).toBeNull();
    press(element, "Escape");
    expect([joining(), module("n")?.getAttribute("aria-pressed")]).toEqual([false, "true"]);
    feed().click();
    feed().click();
    expect(joining()).toBe(false);
    // A press where no module stands lets it go too, and offers nothing, as a conduit dragged there would.
    feed().click();
    element.querySelector<HTMLElement>(".lc-schematic")?.click();
    expect([joining(), element.querySelector(".wb-menu")]).toEqual([false, null]);
    feed().click();
    module("bars")?.click();
    expect(keys(element)).toEqual(["wire:bars.table:n.table"]);
    expect([joining(), module("bars")?.getAttribute("aria-pressed")]).toEqual([false, "true"]);
  });

  /**
   * What the review of the display found where the canvas had moved on: a
   * conduit run pad by pad went into the one input nothing fed yet without
   * asking, though the reader may have meant it to take the place of what
   * fed the other; and once it was run, nothing more was offered, where the
   * canvas's two presses run on from a step they feed, as Marta put a Keep
   * rows standing on its own between two steps.
   */
  it("asks which input at a press too, where more than one could take it, though nothing feeds one of them yet, as the canvas asks", async () => {
    const { element, module } = display("a = nights\nb = nights\njoin left: a");
    await settle();
    module("b")?.click();
    (element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement).click();
    module("join")?.click();
    const pads = [...element.querySelectorAll<HTMLButtonElement>(".lc-choice button")];
    expect([element.querySelector(".lc-choice p")?.textContent, pads.map((pad) => pad.textContent), keys(element)]).toEqual(["Which input of Join does Nights feed?", ["leftin place of Nights", "rightnothing feeds it yet"], ["wire:join.left:a.table"]]);
    pads[0]?.click();
    expect(keys(element)).toEqual(["wire:join.left:b.table"]);
  });

  /**
   * What the review of the question found, which the display asks at more
   * presses now: asked where a finger pressed a module near the foot of a
   * phone's window, it opened there, its first pad half under the site's
   * prompt and its second past the window's foot.
   */
  it("asks which input inside what is seen of the decks, below the line held at their top and above the site's prompt, however near the window's foot the module was pressed", async () => {
    vi.stubGlobal("innerHeight", 844);
    const { element, module } = display("a = nights\nb = nights\njoin left: a");
    await settle();
    const decks = element.querySelector<HTMLElement>(".lc-body")!;
    const prompt = document.createElement("section");
    prompt.append(document.createElement("span"));
    document.body.append(prompt);
    const was = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      if (this === decks) return new DOMRect(107, -300, 255, 1400);
      // Held at the top of the window, as a line held sticky is, the decks having run past it.
      if (this.matches(".lc-status")) return new DOMRect(120, 0, 240, 60);
      if (this.matches(".lc-choice")) return new DOMRect(0, 0, 256, 133);
      if (this === prompt) return new DOMRect(0, 787, 390, 57);
      return was.call(this);
    });
    document.elementFromPoint = (_, y) => (y >= 787 ? prompt.firstElementChild : decks);
    try {
      module("b")?.click();
      (element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement).click();
      module("join")?.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 243, clientY: 756 }));
      const question = element.querySelector<HTMLElement>(".lc-choice")!;
      const top = -300 + Number.parseFloat(question.style.top) - decks.scrollTop;
      expect({ top, foot: top + 133 }).toEqual({ top: 787 - 8 - 133, foot: 787 - 8 });
    } finally {
      Reflect.deleteProperty(document, "elementFromPoint");
    }
  });

  it("is run on, pad by pad, from a step it feeds that gives on what it is fed, where nothing reads that yet, as the canvas's two presses are: the line says what was done and which module to press next, and that press puts the step in the flow", async () => {
    const { element, module, status } = display("n = nights\nbars table: n\nk = keep");
    await settle();
    module("n")?.click();
    (element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement).click();
    module("k")?.click();
    const joining = () => element.querySelector(".lc-world")?.classList.contains("joining");
    const feeding = () => element.querySelector('.lc-give[data-pin="table"] .lc-feed')?.getAttribute("aria-pressed");
    expect([keys(element).sort(), joining(), module("k")?.getAttribute("aria-pressed"), feeding(), module("bars")?.classList.contains("takes"), module("n")?.classList.contains("takes")]).toEqual([["wire:bars.table:n.table", "wire:k.table:n.table"], true, "true", "true", true, false]);
    expect(status()).toBe("Nights now feeds Keep rows. Press the lit module Keep rows should feed; Escape, or Feed again, lets it go.");
    module("bars")?.click();
    expect([keys(element).sort(), joining(), module("bars")?.getAttribute("aria-pressed"), status()]).toEqual([["wire:bars.table:k.table", "wire:k.table:n.table"], false, "true", "Keep rows now feeds Bars, which draws on the board."]);
  });

  /** What the review of the run on found: the module it was run from, pressed again, as a reader does to let go, was refused, a module that cannot feed itself. The canvas lets go of a dot held at a press on its own node. */
  it("is let go of, asked for at a pad or run on from a step, by a press on the module it is run from, as by Feed pressed again: nothing refused, and the line saying what was done", async () => {
    const { element, module, status } = display("n = nights\nbars table: n\nk = keep");
    await settle();
    const joining = () => element.querySelector(".lc-world")?.classList.contains("joining");
    const feed = () => element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement;
    module("n")?.click();
    feed().click();
    module("n")?.click();
    expect([joining(), module("n")?.getAttribute("aria-pressed"), status()], "asked for at Feed").toEqual([false, "true", "Press a module to ask what it takes and gives. Drag the port at its end onto another module to feed it."]);
    feed().click();
    module("k")?.click();
    module("k")?.click();
    await until(() => status() !== "Nights now feeds Keep rows.");
    expect([joining(), module("k")?.getAttribute("aria-pressed"), status()], "run on").toEqual([false, "true", "Nights now feeds Keep rows. What could come after Keep rows is offered in turn."]);
  });

  it("is let go of, run on from a step, by Escape, or by Feed pressed again, the line saying what was done; and is not run on from a step a hand dragged it to, nor from one whose output something reads already", async () => {
    const { element, module, key, status } = display("n = nights\nk = keep\nm = keep\nbars table: m");
    await settle();
    const joining = () => element.querySelector(".lc-world")?.classList.contains("joining");
    const feed = () => element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement;
    const done = "Nights now feeds Keep rows. What could come after Keep rows is offered in turn.";
    module("n")?.click();
    feed().click();
    module("k")?.click();
    expect(joining(), "run on").toBe(true);
    press(element, "Escape");
    await until(() => status() === done);
    expect([joining(), module("k")?.getAttribute("aria-pressed"), status()], "Escape").toEqual([false, "true", done]);
    key("undo").click();
    module("n")?.click();
    feed().click();
    module("k")?.click();
    feed().click();
    await until(() => status() === done);
    expect([joining(), status()], "Feed again").toEqual([false, done]);
    key("undo").click();
    drag(out(module("n")), module("k")!);
    // A browser sends a click where a drag ends, which is no press.
    element.querySelector<HTMLElement>(".lc-schematic")?.click();
    await until(() => status() === done);
    expect([keys(element).sort(), joining(), status()], "dragged").toEqual([["wire:bars.table:m.table", "wire:k.table:n.table"], false, done]);
    module("n")?.click();
    feed().click();
    module("m")?.click();
    expect([keys(element).sort(), joining(), status()], "into a step read already").toEqual([["wire:bars.table:m.table", "wire:k.table:n.table", "wire:m.table:n.table"], false, "Nights now feeds Keep rows."]);
  });

  /**
   * What the review of the run on found: a conduit run on from a step went
   * on waiting through Undo, which took the conduit it was run on by away,
   * the line still saying it fed the step and to press the module the step
   * should feed; Undo again took the step away, and the press after was
   * refused in words that named a kind by its id. The canvas lets go of a
   * dot held at a press off the canvas, and at Ctrl+Z.
   */
  it("is let go of, asked for at a pad or run on from a step, once the blueprint changes by anything but the press it waits for — Undo, Redo, Reset, Ctrl+Z, a dial turned — the line saying what was done instead, and the press after choosing, not feeding", async () => {
    const { element, module, key, status } = display(`${NIGHTS}\nk = keep`);
    await settle();
    const joining = () => element.querySelector(".lc-world")?.classList.contains("joining");
    const feed = () => element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement;
    const runOn = async () => {
      module("n")?.click();
      feed().click();
      module("k")?.click();
      // The run the conduit made ends, and draws the display again: the conduit run on from the step is still asked for.
      await settle();
      expect([joining(), status()], "run on, through the run it made").toEqual([true, "Nights now feeds Keep rows. Press the lit module Keep rows should feed; Escape, or Feed again, lets it go."]);
    };
    const page = ["wire:bars.table:n.table", "wire:n.place:place.value"];
    await runOn();
    key("undo").click();
    expect([joining(), keys(element).sort(), status()], "Undo").toEqual([false, page, "Undone: Nights feeds table of Keep rows. Redo does it again."]);
    module("bars")?.click();
    expect([keys(element).sort(), module("bars")?.getAttribute("aria-pressed")], "the press after Undo").toEqual([page, "true"]);
    key("redo").click();
    expect([joining(), status()], "Redo, the conduit back and nothing asked for").toEqual([false, "Done again: Nights feeds table of Keep rows. Undo takes it back."]);
    key("undo").click();
    await runOn();
    press(element, "z", { ctrlKey: true });
    expect([joining(), keys(element).sort()], "Ctrl+Z").toEqual([false, page]);
    await runOn();
    key("reset").click();
    expect([joining(), keys(element).sort(), status()], "Reset").toEqual([false, page, "Back to the blueprint as the page wrote it."]);
    module("n")?.click();
    feed().click();
    const dial = element.querySelector(".wb-dial select") as HTMLSelectElement;
    dial.value = "WU";
    dial.dispatchEvent(new Event("change"));
    expect([joining(), status()], "a dial turned while Feed waits, which the board says").toEqual([false, "Press a module to ask what it takes and gives. Drag the port at its end onto another module to feed it."]);
    module("k")?.click();
    expect([keys(element).sort(), module("k")?.getAttribute("aria-pressed")], "the press after the dial").toEqual([page, "true"]);
  });

  /**
   * What the review of the line after a conduit found: it said that what
   * could come after the module fed was offered in turn, where Next under it
   * offered nothing, a join fed on one side, which still read nothing on the
   * other; and so did the line after a step put in. Nothing has run on what
   * a conduit feeds as it is run, so what comes after is said once it has.
   */
  it("says, once the module it feeds has run, that what could come after it is offered only where Next under it offers it, or will once the data on its way has come; and where it still reads nothing, to choose where from, as the module asked says", async () => {
    let arrive = (_: string) => {};
    const nights = aKit.kinds.get("nights")!;
    const far: NodeKind = { ...nights, name: "far", title: "Far", run: (values, context) => (context.read("/data/far.json"), nights.run(values, context)) };
    const kit = kitOf([...aKit.kinds.values(), far], [...aKit.types.values()]);
    const { element, module, status } = display("n = nights\nj = join\nf = far\nk = keep", { kit, files: new FilesInBrowser(() => new Promise((resolve) => (arrive = resolve))) });
    await settle();
    const next = () => element.querySelector<HTMLElement>(".lc-next")!;
    const list = (pin: string) => element.querySelector<HTMLSelectElement>(`.lc-take[data-pin="${pin}"] select`)!;
    const choose = (pin: string, title: string) => {
      list(pin).selectedIndex = [...list(pin).options].findIndex((option) => option.textContent === title);
      list(pin).dispatchEvent(new Event("change"));
    };
    module("n")?.click();
    (element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement).click();
    module("j")?.click();
    element.querySelector<HTMLButtonElement>(".lc-choice button")?.click();
    expect(status(), "before it has run").toBe("Nights now feeds left of Join.");
    await until(() => status() !== "Nights now feeds left of Join.");
    expect([status(), next().hidden, element.querySelector(".lc-query-said")?.textContent], "a join fed on one side").toEqual(["Nights now feeds left of Join. Choose where Join reads its right from in the list below.", true, "choose where it reads its right from"]);
    choose("right", "Nights");
    await until(() => status() !== "Nights now feeds right of Join.");
    expect([status(), next().hidden], "and on the other").toEqual(["Nights now feeds right of Join. What could come after Join is offered in turn.", false]);
    module("k")?.click();
    expect(status(), "another module asked, which Next is under now").toBe("Nights now feeds right of Join.");
    choose("table", "Far");
    await until(() => status() !== "Far now feeds Keep rows.");
    expect(status(), "data on its way").toBe("Far now feeds Keep rows. What could come after Keep rows is offered once Far's data has come.");
    arrive("");
    await until(() => status().endsWith("in turn."));
    expect(status(), "come").toBe("Far now feeds Keep rows. What could come after Keep rows is offered in turn.");
  });

  it("says, of a step put in after the module asked, once it has run, what could come after it only where Next under it offers it, and where it still reads nothing, to choose where from", async () => {
    const { element, module, key, status } = display("n = nights");
    await settle();
    const next = () => element.querySelector<HTMLElement>(".lc-next")!;
    module("n")?.click();
    key("add").click();
    element.querySelector<HTMLElement>('.wb-menu [data-kind="join"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await until(() => status() !== "Join: added, fed from Nights.");
    expect([status(), next().hidden], "a join, fed on one side").toEqual(["Join: added, fed from Nights. Choose where Join reads its right from in the list below.", true]);
    module("n")?.click();
    [...element.querySelectorAll<HTMLButtonElement>(".lc-next button")].find((pad) => pad.textContent === "Trend of nights")?.click();
    expect(status(), "before it has run").toBe("Trend: added, fed from Nights.");
    await until(() => status() !== "Trend: added, fed from Nights.");
    expect([status(), next().hidden], "a trend").toEqual(["Trend: added, fed from Nights. What could come after Trend is offered in turn.", false]);
  });

  it("is let go of when the step it was run on from is taken away by Undo, the press after choosing a module, not refused for one that is gone", async () => {
    const { element, module, key, status } = display("n = nights\nbars table: n");
    await settle();
    key("add").click();
    element.querySelector<HTMLElement>('.wb-menu [data-kind="keep"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    module("n")?.click();
    (element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement).click();
    module("keep")?.click();
    expect(element.querySelector(".lc-world")?.classList.contains("joining"), "run on from the step added").toBe(true);
    key("undo").click();
    key("undo").click();
    expect([[...element.querySelectorAll<HTMLElement>(".lc-module")].map((each) => each.dataset["node"]), element.querySelector(".lc-world")?.classList.contains("joining"), status()]).toEqual([["n", "bars"], false, "Undone: Keep rows added. Redo does it again."]);
    module("bars")?.click();
    expect([module("bars")?.getAttribute("aria-pressed"), status()]).toEqual(["true", "Undone: Keep rows added. Redo does it again."]);
  });

  /**
   * What the review of the run on found: a finger pressing a module lit as
   * one that can take the conduit lands at its middle, on a line written
   * under it — the column of Keep rows — which was taken for that input,
   * refused, and the conduit let go.
   */
  it("takes a press on a line written under a module, where that input cannot take it, for a press on the module, as a finger at its middle lands; a port of the module's own is that input, which refuses", async () => {
    const { element, module, status } = display('place = dial "Station" value: X4\nn = nights place: place\nbars table: n\nk = keep column: year\nm = nights');
    await settle();
    const feed = () => element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement;
    const row = (id: string, pin: string) => module(id)!.querySelector<HTMLElement>(`.lc-row[data-pin="${pin}"]`)!;
    module("n")?.click();
    feed().click();
    row("k", "column").click();
    expect([keys(element).sort(), status()], "the column of Keep rows").toEqual([["wire:bars.table:n.table", "wire:k.table:n.table", "wire:n.place:place.value"], "Nights now feeds Keep rows. Press the lit module Keep rows should feed; Escape, or Feed again, lets it go."]);
    row("bars", "x").click();
    expect(keys(element).sort(), "the x of Bars, run on from Keep rows").toEqual(["wire:bars.table:k.table", "wire:k.table:n.table", "wire:n.place:place.value"]);
    module("m")?.click();
    feed().click();
    module("n")!.querySelector<HTMLElement>('.lc-ins .lc-tab[data-pin="place"]')!.click();
    expect([element.querySelector(".lc-world")?.classList.contains("joining"), status()], "the port of the station of Nights").toEqual([false, "Not wired: a table cannot go into place, which takes some words."]);
  });

  /**
   * What the review of the run on found on a phone, where the schematic shows
   * a column of it at a time: the module a conduit fed was brought into view
   * where it stood before the conduit moved it to its column, the stylesheet
   * gliding it there, and measured on its way it is where it was; neither it
   * nor any module lit to be pressed next was in view.
   */
  it("brings the module it feeds into view where it stands once it has glided there, and, asked for at a pad or run on from a step, the nearest module that can take it, to be pressed next", async () => {
    const { element, module, modules } = display("n = nights\nbars table: n\nk = keep\nlate = nights");
    await settle();
    /** Where each module stood as the action began: a browser measures one on its way where the glide has it, which is there. */
    let stood = new Map<string, string>();
    const was = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const left = (this as HTMLElement).dataset?.["node"] === undefined ? (this as HTMLElement).style?.left : stood.get((this as HTMLElement).dataset["node"] ?? "");
      return left ? new DOMRect(Number.parseFloat(left), 0, 100, 40) : was.call(this);
    });
    const brought: number[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      brought.push(this.getBoundingClientRect().left);
    };
    /** Where each module stands now, the glide over. */
    const standing = (id: string) => Number.parseFloat(module(id)?.style.left ?? "");
    const begin = () => {
      stood = new Map(modules().map((id) => [id ?? "", module(id ?? "")?.style.left ?? ""]));
      brought.length = 0;
    };
    try {
      module("n")?.click();
      begin();
      (element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement).click();
      expect(brought, "Feed: Keep rows, the nearest that can take it").toEqual([standing("k")]);
      begin();
      module("k")?.click();
      expect([standing("k") !== Number.parseFloat(stood.get("k") ?? ""), brought], "run on from Keep rows, moved to its column: it, and then Bars").toEqual([true, [standing("k"), standing("bars")]]);
    } finally {
      delete (Element.prototype as Partial<Element>).scrollIntoView;
    }
  });

  /** What the mutation tool found, breaking the lines that find the nearest: no test had two modules that could take the conduit, so none said which was the nearer, nor from which module it was measured. */
  it("brings into view, of the modules a conduit asked for at Feed could feed, the one nearest the module it runs from, its column first, as a phone shows a column at a time: one further down its column before one a column across, fewer rows away", async () => {
    const { element, module } = display("n = nights\nbars table: n\nm = nights\ns = sort table: m\nk = keep\nj = keep");
    await settle();
    const brought: string[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      brought.push(`${(this as HTMLElement).style.left} ${(this as HTMLElement).style.top}`);
    };
    const at = (id: string) => `${module(id)?.style.left} ${module(id)?.style.top}`;
    const placed = (id: string) => [Number(module(id)?.dataset["column"]), Number(module(id)?.dataset["row"])];
    /** Feed pressed under the module asked, and what it brought into view. */
    const fed = (id: string) => {
      module(id)?.click();
      brought.length = 0;
      (element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement).click();
      return [...brought];
    };
    try {
      expect(["n", "bars", "s", "k", "j"].map(placed), "Nights and Bars on the first row, Sort a row down from Bars, Keep rows and the other two and three rows down from Nights").toEqual([[0, 0], [1, 0], [1, 1], [0, 2], [0, 3]]);
      expect(fed("n"), "from Nights, Keep rows, down its column, before Sort, a column across").toEqual([at("k")]);
      module("n")?.click();
      expect(fed("s"), "from Sort, Bars, up its column, before Keep rows, a column across").toEqual([at("bars")]);
    } finally {
      delete (Element.prototype as Partial<Element>).scrollIntoView;
    }
  });

  /** What the mutation tool found, breaking the line that adds what the menu of kinds took: only a note is written beside the module chosen, and nothing held that anything else was not. */
  it("writes a module added from Add at the end of the text, with a picture chosen, which nothing can come after: only a note goes beside it, being about it", async () => {
    const { element, module, key, kept } = display("n = nights\nbars table: n\nm = nights");
    await settle();
    module("bars")?.click();
    key("add").click();
    element.querySelector<HTMLElement>('.wb-menu [data-kind="sort"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(kept.at(-1)?.split("\n")).toEqual(["n = nights", "bars table: n", "m = nights", "sort"]);
  });

  it("is taken out by the pad beside the input it feeds", async () => {
    const { element, module, kept, status } = display(NIGHTS);
    await settle();
    module("n")?.click();
    (element.querySelector('.lc-take[data-pin="place"] .lc-cut') as HTMLButtonElement).click();
    expect(keys(element)).toEqual(["wire:bars.table:n.table"]);
    expect(kept.at(-1)).toBe('place = dial "Station" value: X4\nn = nights\nbars "Nights a year" table: n');
    expect(status()).toBe("Conduit taken out. Undo brings it back.");
  });

  it("is let go of when the hand is called away", async () => {
    const { element, module } = display("n = nights\nbars");
    await settle();
    point(out(module("n")), "pointerdown");
    point(module("bars")!, "pointermove", 300, 20);
    point(module("bars")!, "pointercancel", 300, 20);
    expect(element.querySelector(".lc-world")?.classList.contains("joining")).toBe(false);
    point(module("bars")!, "pointerup", 300, 20);
    expect(keys(element)).toEqual([]);
  });

  it("is let go of, with the help and the module chosen, when another of the page's blueprints opens: the next module pressed there is chosen, not fed", async () => {
    const two = anExample('place = dial "Station" value: X4\nn = nights place: place', "Two");
    const { element, module, key, status } = display([anExample(NIGHTS, "One"), two]);
    await settle();
    module("n")?.click();
    (element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement).click();
    key("help").click();
    expect(status()).toBe("Press the module it should feed: those that can take it are lit. Escape, or Feed again, lets it go.");
    (element.querySelector(".lc-flip-on") as HTMLButtonElement).click();
    expect(element.querySelector(".lc-title")?.textContent).toBe("Two");
    expect([element.querySelector(".lc-world")?.classList.contains("joining"), element.querySelectorAll(".lc-module.takes, .lc-module.chosen").length, element.querySelector(".lc-help")]).toEqual([false, 0, null]);
    expect(status()).not.toContain("Press the module it should feed");
    const before = keys(element);
    module("place")?.click();
    expect(keys(element)).toEqual(before);
    expect(module("place")?.getAttribute("aria-pressed")).toBe("true");
  });

  it("is let go of when an agent writes another blueprint while a hand runs it: moved and let go after, it runs nothing in the new one", async () => {
    const { console, element, module } = display("n = nights\nbars");
    await settle();
    point(out(module("n")), "pointerdown");
    point(module("bars")!, "pointermove", 300, 20);
    expect(element.querySelector(".lc-world")?.classList.contains("joining")).toBe(true);
    console.ask("n = nights\nbars\nreadout");
    expect(element.querySelector(".lc-world")?.classList.contains("joining")).toBe(false);
    point(module("bars")!, "pointermove", 300, 20);
    point(module("bars")!, "pointerup", 300, 20);
    expect(keys(element)).toEqual([]);
    expect(element.querySelector(".wb-menu")).toBeNull();
  });

  it("is let go of, with the menu it asked for, when an agent writes another blueprint after it was let go where nothing stands", async () => {
    const { console, element, module } = display("n = nights\nbars");
    await settle();
    drag(out(module("n")), element.querySelector(".lc-schematic")!, 900, 900);
    expect(element.querySelector(".wb-menu")).not.toBeNull();
    console.ask("m = nights\nbars");
    expect(element.querySelector(".wb-menu")).toBeNull();
  });

  it("is let go of when an agent writes another blueprint over the one it was asked for in", async () => {
    const { console, element, module, key, status } = display(NIGHTS);
    await settle();
    module("n")?.click();
    (element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement).click();
    key("help").click();
    console.ask('place = dial "Station" value: X4\nn = nights place: place\nshow-table');
    expect(status()).toBe("Written by an agent. Undo, or Reset, goes back.");
    expect(element.querySelector(".lc-help")).toBeNull();
    const before = keys(element);
    module("show-table")?.click();
    expect(keys(element)).toEqual(before);
  });

  /** What the review of the display on a phone found, as it had of the menu: the line said to press Escape, which a phone has none of, while a conduit asked for at Feed waited, and while a question asked which input. */
  it("says, of a conduit asked for at Feed under fingers, run on from a step or not, to tap the module it should feed, and that Feed again lets it go; and of a question, that a tap elsewhere lets the conduit go: no Escape", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", media: query }));
    const { element, module, status } = display("a = nights\nk = keep\nj = join");
    await settle();
    const feed = () => element.querySelector('.lc-give[data-pin="table"] .lc-feed') as HTMLButtonElement;
    module("a")?.click();
    feed().click();
    const said = [status()];
    module("k")?.click();
    said.push(status());
    module("j")?.click();
    said.push(status());
    expect(said).toEqual([
      "Tap the module it should feed: those that can take it are lit. Feed again lets it go.",
      "Nights now feeds Keep rows. Tap the lit module Keep rows should feed; Feed again lets it go.",
      "Say which, at the pads; a tap elsewhere lets the conduit go.",
    ]);
  });

  /**
   * Under fingers the menu holds the keyboard, which a phone shows none of
   * until its search is tapped, and a phone has no Escape: the review found
   * the display still saying to type, and to press Escape.
   */
  it("says, of the menu of kinds open under fingers, to tap its search to narrow it, and that a tap elsewhere closes it, or lets the conduit go: no typing, and no Escape", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", media: query }));
    const { element, module, key, status } = display("n = nights\nbars table: n");
    await settle();
    const said: string[] = [];
    /** What the display says while the menu is open, the menu then closed by a tap elsewhere. */
    const heard = () => {
      said.push(status());
      document.body.dispatchEvent(new Pointer("pointerdown", { bubbles: true, pointerType: "touch" } as PointerEventInit));
      expect(element.querySelector(".wb-menu"), "closed by a tap elsewhere").toBeNull();
    };
    key("add").click();
    heard();
    module("n")?.click();
    key("add").click();
    heard();
    drag(out(module("n")), element.querySelector(".lc-schematic")!, 900, 900);
    heard();
    expect(said).toEqual([
      "Choose what to add, tapping the search to narrow it; a tap elsewhere closes the menu. What it needs is run to it once it is there.",
      "Choose what comes after Nights, tapping the search to narrow it; a tap elsewhere closes the menu. It goes in after it, as Next puts what it offers.",
      "Choose what it feeds, tapping the search to narrow it; a tap elsewhere lets the conduit go.",
    ]);
  });
});

describe("a module moved by hand on the display of a starship", () => {
  const FAN = "n = nights\nbars table: n\nshow-table table: n";
  /** A hand that takes a module by its name and carries it so far down, or up. */
  const carry = (module: Element | null | undefined, by: number, type = "mouse") => {
    const name = module?.querySelector(".lc-name") as HTMLElement;
    name.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, clientX: 200, clientY: 10, pointerType: type }));
    point(document.body, "pointermove", 200, 10 + by);
    return () => point(document.body, "pointerup", 200, 10 + by);
  };

  it("is carried down its column onto another row, changes places with what stood there, and stays there", async () => {
    const { element, module, status } = display(FAN);
    await settle();
    const top = (id: string) => Number.parseFloat(module(id)?.style.top ?? "");
    const under = top("show-table");
    expect([top("bars"), under > 0]).toEqual([0, true]);
    const letGo = carry(module("bars"), under);
    expect(module("bars")?.classList.contains("moving")).toBe(true);
    expect(element.querySelector(".lc-slot")).not.toBeNull();
    expect(top("show-table")).toBe(0);
    expect(status()).toBe("Let go to stand it on this row. A module keeps its column: the flow says which.");
    letGo();
    expect([top("show-table"), top("bars") > 0]).toEqual([0, true]);
    expect([module("bars")?.classList.contains("moving"), module("bars")?.style.transform, element.querySelector(".lc-slot")]).toEqual([false, "", null]);
    expect(status()).toBe("Moved: everything else stays where it stood. Tidy hands the layout back to the display.");
  });

  it("is named by Undo as a module put on another row, by a hand or by the keys, and Tidy as Tidy: the blueprint holds neither, so the display says them", async () => {
    const { element, module, key } = display(FAN);
    await settle();
    carry(module("bars"), Number.parseFloat(module("show-table")?.style.top ?? ""))();
    expect(key("undo").title, "carried by a hand").toBe("Undo: Bars put on another row (Ctrl+Z)");
    key("tidy").click();
    expect(key("undo").title).toBe("Undo: Tidy (Ctrl+Z)");
    await settle();
    module("show-table")?.click();
    press(element, "ArrowUp", { altKey: true });
    expect(key("undo").title, "by the keys").toBe("Undo: Table put on another row (Ctrl+Z)");
  });

  it("is held where it stands by a text applied, as by a hand, through what is done next: a module taken out at once leaves the one written above another under it, where the display found it a place, until Tidy puts it first", async () => {
    const { element, module, key } = display(FAN);
    await settle();
    const rowOf = (id: string) => module(id)?.dataset["row"];
    module("show-table")?.click();
    key("text").click();
    const area = element.querySelector(".wb-text textarea") as HTMLTextAreaElement;
    area.value = area.value.replace("bars = bars", 'bars "Above" table: n\nbars = bars');
    (element.querySelector(".wb-apply") as HTMLButtonElement).click();
    expect([rowOf("bars"), rowOf("show-table"), rowOf("bars-2")], "the one written above, put under the rest").toEqual(["0", "1", "2"]);
    press(element, "Delete");
    expect([module("show-table"), rowOf("bars"), rowOf("bars-2"), key("tidy").disabled]).toEqual([null, "0", "1", false]);
    key("tidy").click();
    expect([rowOf("bars-2"), rowOf("bars")], "the display's own: the one written first, first").toEqual(["0", "1"]);
  });

  it("is not held where it stands by a text applied as it stood, which does nothing: taken out after, a module lets the one under it come up, the layout still the display's", async () => {
    const { element, module, key } = display(FAN);
    await settle();
    const top = (id: string) => Number.parseFloat(module(id)?.style.top ?? "");
    expect([top("bars"), top("show-table") > 0]).toEqual([0, true]);
    module("bars")?.click();
    key("text").click();
    (element.querySelector(".wb-apply") as HTMLButtonElement).click();
    press(element, "Delete");
    expect([module("bars"), top("show-table"), key("tidy").disabled]).toEqual([null, 0, true]);
  });

  it("is one step, which Undo takes back, and Tidy hands the layout back to the display", async () => {
    const { module, key } = display(FAN);
    await settle();
    const top = (id: string) => Number.parseFloat(module(id)?.style.top ?? "");
    expect(key("tidy").disabled).toBe(true);
    carry(module("bars"), top("show-table"))();
    expect([top("show-table"), key("tidy").disabled]).toEqual([0, false]);
    key("undo").click();
    expect([top("bars"), key("tidy").disabled]).toEqual([0, true]);
    key("redo").click();
    expect(top("show-table")).toBe(0);
    key("tidy").click();
    expect([top("bars"), key("tidy").disabled]).toEqual([0, true]);
    key("undo").click();
    expect(top("show-table")).toBe(0);
  });

  it("stays where it was put through what is done after, until Reset, and is not what another blueprint is told", async () => {
    const { element, module, key } = display([anExample(FAN, "Fan"), anExample(FAN, "Another")]);
    await settle();
    const top = (id: string) => Number.parseFloat(module(id)?.style.top ?? "");
    carry(module("bars"), top("show-table"))();
    await settle();
    module("n")?.click();
    const from = element.querySelector('.lc-take[data-pin="from"] input') as HTMLInputElement;
    from.value = "2010";
    from.dispatchEvent(new Event("change"));
    await settle();
    expect(top("show-table")).toBe(0);
    (element.querySelector(".lc-flip-on") as HTMLButtonElement).click();
    expect(top("bars")).toBe(0);
    (element.querySelector(".lc-flip-back") as HTMLButtonElement).click();
    key("reset").click();
    expect(top("bars")).toBe(0);
  });

  it("is no change to the reader's version, which is the blueprint's text and says nothing of rows: nothing is kept of it, Reset has nothing to take back, the blueprint is still the page's own and marked yours nowhere, and Undo or Tidy put it back; nor is a version kept as the page wrote it the reader's, the page opened again", async () => {
    const examples = [anExample(FAN, "Fan"), anExample(FAN, "Another")];
    const { element, module, key, kept } = display(examples);
    await settle();
    const whose = () => element.querySelector(".lc-whose")?.textContent;
    const marked = () => {
      key("examples").click();
      const listed = [...element.querySelectorAll("[role=dialog] li button")].map((button) => button.querySelector(".wb-mine") !== null);
      key("examples").click();
      return listed;
    };
    carry(module("bars"), Number.parseFloat(module("show-table")?.style.top ?? ""))();
    expect([kept, whose(), key("reset").disabled, key("undo").disabled, key("tidy").disabled]).toEqual([[null], "the page's own", true, false, false]);
    expect(marked()).toEqual([false, false]);
    const again = display(examples, {}, { Fan: FAN });
    expect([again.status(), again.element.querySelector(".lc-whose")?.textContent, again.key("reset").disabled], "kept as the page wrote it, by a display that kept rows so").toEqual([expect.not.stringContaining("As you left it"), "the page's own", true]);
    const other = display(examples, { start: { example: examples[1]! } }, { Fan: FAN });
    other.key("examples").click();
    expect([...other.element.querySelectorAll("[role=dialog] li button")].map((button) => button.querySelector(".wb-mine") !== null), "not opened yet").toEqual([false, false]);
  });

  it("is left where it stood when it is let go on its own row, or the hand is called away, and a press is still a press", async () => {
    const { module, key } = display(FAN);
    await settle();
    const top = (id: string) => Number.parseFloat(module(id)?.style.top ?? "");
    carry(module("bars"), 12)();
    expect([top("bars"), key("undo").disabled]).toEqual([0, true]);
    carry(module("bars"), top("show-table"));
    point(document.body, "pointercancel");
    expect([top("bars"), module("bars")?.classList.contains("moving")]).toEqual([0, false]);
    carry(module("bars"), 2)();
    module("bars")?.click();
    expect(module("bars")?.getAttribute("aria-pressed")).toBe("true");
  });

  it("is let go of when an agent writes another blueprint while it is carried: letting go then moves nothing in the new one", async () => {
    const { console, module, status, key } = display(FAN);
    await settle();
    const letGo = carry(module("bars"), Number.parseFloat(module("show-table")?.style.top ?? ""));
    expect(module("bars")?.classList.contains("moving")).toBe(true);
    console.ask(`${FAN}\nm = nights`);
    expect(module("bars")?.classList.contains("moving")).toBe(false);
    letGo();
    expect(status()).toBe("Written by an agent. Undo, or Reset, goes back.");
    expect(Number.parseFloat(module("bars")?.style.top ?? "")).toBe(0);
    key("undo").click();
    expect(key("undo").disabled).toBe(true);
  });

  it("is not carried by a finger, which moves the page", async () => {
    const { module } = display(FAN);
    await settle();
    carry(module("bars"), 90, "touch");
    expect(module("bars")?.classList.contains("moving")).toBe(false);
  });

  it("goes no further down than a row of its own at the bottom, nor up than one at the top, where a row nothing stands on is closed: put there, nothing a reader sees has moved, which is no step and is said, so that Undo takes back the last move seen", async () => {
    const { element, module, key, status } = display("n = nights\nbars table: n");
    await settle();
    const top = (id: string) => Number.parseFloat(module(id)?.style.top ?? "");
    module("bars")?.click();
    press(element, "ArrowDown", { altKey: true });
    const below = top("bars");
    expect([below > 0, status()]).toEqual([true, "Moved: everything else stays where it stood. Tidy hands the layout back to the display."]);
    press(element, "ArrowDown", { altKey: true });
    expect([top("bars"), status()], "a row further down").toEqual([below, "Already alone on the last row: there is no row below it to put it on."]);
    carry(module("bars"), 300)();
    expect([top("bars"), status()], "carried further down").toEqual([below, "Already alone on the last row: there is no row below it to put it on."]);
    // The press a browser sends where a drag ended is not one; the next is.
    await settle();
    module("n")?.click();
    press(element, "ArrowUp", { altKey: true });
    expect([top("n"), top("bars"), status()], "a row further up").toEqual([0, below, "Already alone on the first row: there is no row above it to put it on."]);
    key("undo").click();
    expect([top("bars"), key("undo").disabled, key("tidy").disabled], "one Undo").toEqual([0, true, true]);
  });

  it("offers Tidy only while the layout is not the display's own: a module carried down and back up again is where the display would put it", async () => {
    const { element, module, key } = display("n = nights\nbars table: n");
    await settle();
    module("bars")?.click();
    press(element, "ArrowDown", { altKey: true });
    expect(key("tidy").disabled).toBe(false);
    press(element, "ArrowUp", { altKey: true });
    expect([Number.parseFloat(module("bars")?.style.top ?? ""), key("tidy").disabled]).toEqual([0, true]);
  });

  it("goes a row down, or up, when it is the one chosen and Alt is held with an arrow", async () => {
    const { element, module } = display(FAN);
    await settle();
    const top = (id: string) => Number.parseFloat(module(id)?.style.top ?? "");
    module("bars")?.click();
    press(element, "ArrowDown", { altKey: true });
    expect(top("show-table")).toBe(0);
    press(element, "ArrowUp", { altKey: true });
    expect(top("bars")).toBe(0);
    press(element, "ArrowDown");
    expect(top("bars")).toBe(0);
  });
});
