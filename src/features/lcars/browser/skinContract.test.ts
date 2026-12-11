// @vitest-environment jsdom
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import type { Example } from "../../../platform/blueprint/text/examplesOf";
import { kitOf } from "../../../platform/blueprint/kitOf";
import type { NodeKind } from "../../../platform/blueprint/NodeKind";
import { BoardView } from "../../../platform/workbench/browser/BoardView";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { Workbench } from "../../../platform/workbench/browser/Workbench";
import { LcarsConsole } from "./LcarsConsole";

/**
 * The display draws the frame's own board and panels — the dials, the
 * pictures, the menu of kinds, the page's blueprints, the text, a look at what
 * a module gives — and its stylesheets restyle them as black glass, by the
 * frame's class names and the blueprints' colours. No import says so: a class
 * renamed in the workbench, or a colour the blueprints gain, would strip the
 * display of its look or let the page's paper into it, and nothing would
 * fail. Nor does anything join its sizes to its stylesheets: the console
 * writes each size of SCHEMATIC on itself, and the schematic writes on each
 * conduit where the flow has come, as properties the stylesheets read; one
 * the stylesheets set as well would lose to the one on the element, unseen.
 */

// Not from import.meta.url: in a page made by jsdom, Vite makes new URL(…, import.meta.url) an address on the page, which node's files refuse.
const FEATURE = join(__dirname, "..");
const BLUEPRINTS = join(__dirname, "../../../platform/blueprint/blueprint.css");

/** A stylesheet without its comments, which name classes and properties too. */
const read = (path: string) => readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const sheetsIn = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sheetsIn(path);
    return entry.name.endsWith(".css") ? [path] : [];
  });
/** Every stylesheet of the display, as one. */
const display = sheetsIn(FEATURE).map(read).join("\n");
/** Every stylesheet of the site, in the order of the cascade: the list, each import read where it stands, as the build reads it. */
const cascade = (path: string): string => read(path).replace(/@import\s+["']([^"']+)["'][^;]*;/g, (_, specifier: string) => cascade(join(dirname(path), specifier)));
/**
 * The site's stylesheets as a touch screen has them once a finger has
 * tapped something: what it asks of a screen with no pointer that hovers, or
 * a coarse one, it is; and a tap leaves what it tapped hovered, which here is
 * what is marked tapped, since jsdom hovers nothing. What a screen with a
 * pointer that hovers is asked for, it is not, as jsdom has it.
 */
const touched = cascade(join(__dirname, "../../../styles.css"))
  .replace(/@media\s*\(\s*(?:hover:\s*none|pointer:\s*coarse)\s*\)/g, "@media screen")
  .replace(/:hover\b/g, "[data-tapped]");

const selectorsOf = (css: string) =>
  [...css.matchAll(/([^{};]+)\{/g)].map((found) => (found[1] ?? "").trim()).filter((selector) => !selector.startsWith("@") && !/^(from|to|[\d.]+%)$/.test(selector));
/**
 * What each rule of the display that names the frame's markup asks of it: the
 * selector from the frame's first class on — the workbench's, wb-, or the
 * blueprints', bp- — without what a reader does to it or what is drawn beside
 * it (:hover, ::before), which no markup carries, nor what it tells apart
 * (:not(), [aria-pressed]), which a rule may meet in a state not shown here.
 */
const FRAME_RULES = [
  ...new Set(
    selectorsOf(display)
      .flatMap((list) => list.split(/,(?![^(]*\))/))
      .flatMap((selector) => {
        const bare = selector.replace(/\[[^\]]*\]/g, "").replace(/::?[\w-]+(?:\((?:[^()]|\([^()]*\))*\))?/g, "");
        const from = bare.search(/\.(?:wb|bp)-/);
        return from < 0 ? [] : [bare.slice(from).trim()];
      }),
  ),
];
const setIn = (css: string, prefix: string) => new Set([...css.matchAll(new RegExp(`(${prefix}[\\w-]+)\\s*:`, "g"))].map((found) => found[1] ?? ""));
const readIn = (css: string, prefix: string) => new Set([...css.matchAll(new RegExp(`var\\(\\s*(${prefix}[\\w-]+)`, "g"))].map((found) => found[1] ?? ""));
/** Each rule of the display, those a size asks for among them: its selectors, and what it sets. */
const rules = [...display.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selectors = "", body = ""]) => ({
  selectors: selectors.split(",").map((one) => one.trim()),
  said: Object.fromEntries(body.split(";").map((line) => line.split(":").map((part) => part.trim())).filter(([name, value]) => name && value)) as Record<string, string>,
}));
/** What every rule of the display for one selector sets, at whatever size, the last said of each property kept. */
const of = (selector: string): Record<string, string> => Object.assign({}, ...rules.filter((rule) => rule.selectors.includes(selector)).map((rule) => rule.said));
/** Whether any rule of the display for one selector sets a property, at whatever size. */
const sets = (selector: string, property: string) => rules.some((rule) => rule.selectors.includes(selector) && property in rule.said);

const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
/** A number kept in a file that never comes, so that what is drawn from it waits; and another that does, until it is asked for in one that never comes. */
const NEVER = "/data/never.txt";
const NOW = "/data/now.txt";
const fetched: NodeKind = {
  name: "fetched",
  title: "Fetched",
  role: "source",
  shelf: "Test",
  summary: "a number kept in a file",
  inputs: [{ name: "file", label: "file", type: "text", initial: NEVER }],
  outputs: [{ name: "value", label: "value", type: "number" }],
  run: ({ file }, { read }) => ({ outputs: { value: Number(read(String(file))) } }),
};
const kit = kitOf([...aKit.kinds.values(), fetched], [...aKit.types.values()]);
/**
 * A dial a slider turns, a dial a list turns that says what its value is, a table, a column that says what it is, a picture with words of the reader's under it, a note, a table and a figure painted, two
 * series and their legend, a fitted line, a table with more rows than it shows, a number with its unit and what
 * it is, a change with which way it goes and the years its line was fitted without, a picture waiting for a file, a picture with nothing to paint, and a filter that keeps a stretch of years,
 * written as two lists; and a number painted, kept while the file it is drawn from is asked for anew.
 */
const EVERYTHING: Example = {
  title: "Everything",
  slug: "everything",
  about: "Every picture the display restyles.",
  text: [
    'from = dial "From" value: 2000',
    'where = dial "Where" value: X4',
    "n = nights from: from place: where",
    'f = formula table: n name: twice formula: "nights * 2"',
    'bars "Nights a year" table: n caption: "Made up, two more each year."',
    'note "Read me" text: "Words of the reader\'s own, among the pictures."',
    'show-table "The nights" table: f rows: 2',
    'lines "Both" table: f x: "year" y: "nights" and: "twice"',
    'scatter "Against twice" table: f',
    'readout "One" value: 1 unit: "night" about: "the first"',
    "s = summary table: n column: year",
    'readout "The middle year" value: s.mean',
    "t = trend table: k",
    'readout "Each decade" value: t.per-ten unit: "nights"',
    "w = fetched",
    'readout "Waiting" value: w',
    'bars "Nothing yet"',
    'k = keep "Some years" table: n column: year is: between value: "2001 2003"',
    `c = fetched file: "${NOW}"`,
    'readout "Again" value: c',
  ].join("\n"),
};
const BARS: Example = { title: "Bars", slug: "bars", about: "", text: "m = nights\nbars table: m" };

/** What a test has shown, to stop once it is done: a display keeps working, and listening to the window, until it is stopped. */
const benches: LcarsConsole[] = [];
/** jsdom lays nothing out, so it has nowhere to scroll to: asked to, the page stays where it is. */
function nowhereToScroll(): void {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  Element.prototype.scrollIntoView ??= () => {};
}
/** Whatever was shown, stopped and taken away. */
function cleared(): void {
  for (const bench of benches.splice(0)) bench.stop();
  document.body.replaceChildren();
  vi.restoreAllMocks();
}
/** What a walk of the display through every look it has met on the way. */
interface Walked {
  readonly met: ReadonlySet<string>;
  readonly properties: ReadonlySet<string>;
}
/** The display with a blueprint on it, opened as a reader opens it, and every rule of the frame's it met and property written on anything it showed on the way. */
async function shown(): Promise<Walked> {
  const files = new FilesInBrowser((path) => (path.includes("never") ? new Promise<string>(() => {}) : Promise.resolve("")));
  // Bars as the reader left it on another day, which the page's blueprints mark as theirs.
  const bench = new LcarsConsole({ kit, files, examples: [EVERYTHING, BARS], own: { get: (example) => (example === BARS ? "m = nights from: 2001\nbars table: m" : null), set: () => {} }, linkTo: String, copy: async () => {} });
  benches.push(bench);
  document.body.replaceChildren(bench.element);
  bench.wake();
  // A run, and another once the files it asked for that come are here.
  await settle();
  await settle();
  const met = new Set<string>();
  const properties = new Set<string>();
  const look = () => {
    // Asked once for every rule not met yet, rather than once a rule each time: a query of the whole display for each of seventy rules, twenty times over, took most of the walk, and ran it out of its time on a busy machine.
    const unmet = FRAME_RULES.filter((rule) => !met.has(rule));
    const found = unmet.length > 0 ? [...document.querySelectorAll(unmet.join(", "))] : [];
    for (const rule of unmet) if (found.some((element) => element.matches(rule))) met.add(rule);
    for (const element of document.querySelectorAll<HTMLElement>("*")) {
      for (let at = 0; at < (element.style?.length ?? 0); at += 1) properties.add(element.style.item(at));
    }
  };
  const press = (selector: string) => {
    const button = document.querySelector<HTMLElement>(selector);
    if (!button) throw new Error(`nothing to press at ${selector}`);
    button.focus();
    button.click();
    look();
  };
  const key = (name: string) => {
    document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
    look();
  };
  look();
  // How a picture is worked out, asked under it: its bracket lit while its way is.
  press(".wb-board .wb-how");
  press('.lc-module[data-node="f"]');
  press('.lc-module[data-node="k"]');
  press('button[title^="Add a"]');
  key("ArrowDown");
  key("Escape");
  press('button[title^="Open another"]');
  key("Escape");
  press('button[title^="The blueprint as text"]');
  key("Escape");
  press('button[title^="Help"]');
  key("Escape");
  // A dial turned: what it changed marked, and the number it changed with what it was under it.
  const from = document.querySelector<HTMLInputElement>('.wb-dial[data-node="from"] input');
  if (!from) throw new Error("no dial From on the board");
  from.value = "2001";
  from.dispatchEvent(new Event("input", { bubbles: true }));
  from.dispatchEvent(new Event("change", { bubbles: true }));
  await settle();
  look();
  // The number painted, its file asked for anew, which never comes: kept, greyed, while it is on its way.
  bench.ask(EVERYTHING.text.replace(NOW, "/data/never-again.txt"));
  await settle();
  look();
  // On the whole window, a blueprint of the reader's own begun from where its data comes from; then, among the page's blueprints, its name being written over, and the question whether to throw it away.
  press('button[title^="Full"]');
  press('button[title^="New:"]');
  press(".wb-new li button");
  await settle();
  press('button[title^="Open another"]');
  press(".wb-yours .wb-yours-rename");
  key("Escape");
  press(".wb-yours .wb-throw");
  key("Escape");
  return { met, properties };
}

describe("the display's look, and the frame it restyles", () => {
  beforeEach(nowhereToScroll);
  afterEach(cleared);

  describe("walked through every look it has", () => {
    /**
     * One walk, asked two questions: the walk is most of what either costs,
     * and what it meets and what it writes are the same whichever asks. About
     * half a second alone, and up to three and a half when three checks run
     * at once, as they do when agents commit together, the first walk of a
     * run paying besides for the display's code compiled on the way: within
     * the ten seconds a hook is given, so it has no time of its own.
     */
    let walked: Walked;
    beforeAll(async () => {
      nowhereToScroll();
      try {
        walked = await shown();
      } finally {
        cleared();
      }
    });

    it("restyles only what the frame shows: each of its rules that names the frame's markup meets something on its board, in the menu of kinds, the page's blueprints and the reader's own, where a new one's data comes from, the text, the help, or a look at what a module gives", () => {
      const { met } = walked;
      expect(FRAME_RULES.filter((rule) => !met.has(rule)), "a rule of the display's restyles what the frame no longer writes: follow the frame's new name, or show here what writes it").toEqual([]);
      expect(FRAME_RULES).toEqual(expect.arrayContaining([".wb-examples li > button.current", ".wb-new .wb-shelf", ".wb-yours li.asking .wb-yours-tools", ".bp-plot .legend text", ".bp-card.waiting .bp-problem", ".bp-card.changed figcaption", ".bp-was"]));
    });

    it("reads no property of its own that nothing sets, and none set twice: its stylesheets set its colours and its spacing, the console each size of SCHEMATIC, the schematic where the flow has come on each conduit", () => {
      const { properties } = walked;
      const wanted = readIn(display, "--lc-");
      const bySheets = setIn(display, "--lc-");
      const onTheDisplay = new Set([...properties].filter((name) => name.startsWith("--lc-")));
      expect({
        setByNothing: [...wanted].filter((name) => !bySheets.has(name) && !onTheDisplay.has(name)),
        // An inline property wins over any rule, so the stylesheets' own would never be seen.
        setTwice: [...onTheDisplay].filter((name) => bySheets.has(name)),
      }, "set each property the display reads once: in its stylesheets, or on the element by the console or the schematic").toEqual({ setByNothing: [], setTwice: [] });
      expect([...onTheDisplay]).toEqual(expect.arrayContaining(["--lc-pad", "--lc-step", "--lc-from"]));
    });
  });

  it("lets a panel opened over the decks scroll inside itself, never taller than the decks nor than the window: the glass cuts off whatever stands out of it, as it cut a phone's list of the page's blueprints after the eighth", () => {
    expect(of(".app .lcars")["overflow"]).toBe("clip");
    for (const panel of [".app .lcars .wb-examples", ".app .lcars .wb-text", ".app .lc-help"])
      expect([of(panel)["position"], of(panel)["overflow-y"], of(panel)["max-height"]], panel).toEqual(["absolute", "auto", expect.stringMatching(/^min\(calc\(100% - 1rem\), calc\(100s?vh - 6rem\)\)$/)]);
  });

  /**
   * What the review of the display's menu found: the menu of kinds, and a
   * question, dimmed everything under them, the line held at the top of the
   * decks among it, which says how to choose from them; a panel, the one
   * thing open while it is, is all there is to read.
   */
  it("keeps the line at the top of the decks over the shade of the menu of kinds and of a question, which it says how to answer, and under a panel", async () => {
    const sheet = document.createElement("style");
    sheet.textContent = touched;
    document.head.append(sheet);
    try {
      const page = document.createElement("div");
      page.className = "app";
      const bench = new LcarsConsole({ kit, files: new FilesInBrowser(async () => ""), examples: [{ title: "Join", slug: "join", about: "", text: "a = nights\njoin" }], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
      benches.push(bench);
      page.append(bench.element);
      document.body.replaceChildren(page);
      bench.wake();
      await settle();
      const height = (selector: string) => Number(getComputedStyle(bench.element.querySelector(selector)!).zIndex);
      bench.element.querySelector<HTMLElement>(".lc-key-add")!.click();
      const menu = height(".wb-menu");
      bench.element.querySelector<HTMLElement>(".lc-key-add")!.click();
      bench.element.querySelector<HTMLElement>('.lc-module[data-node="a"]')!.click();
      bench.element.querySelector<HTMLElement>('.lc-give[data-pin="table"] .lc-feed')!.click();
      bench.element.querySelector<HTMLElement>('.lc-module[data-node="join"]')!.click();
      const question = height(".lc-choice");
      bench.element.querySelector<HTMLElement>(".lc-key-help")!.click();
      const panel = height(".lc-help");
      const line = height(".lc-status");
      expect([line > menu, line > question, panel > line], "over the menu, over a question, under a panel").toEqual([true, true, true]);
    } finally {
      sheet.remove();
    }
  });

  it("cuts the line at the top of the work after its last whole line, at any size: what it clips shows in its padding, and a phone saw the top half of a fourth line under the third", () => {
    const line = ".app .lcars .lc-status";
    expect([of(line)["overflow"], sets(line, "-webkit-line-clamp")]).toEqual(["hidden", true]);
    expect(["padding", "padding-block", "padding-bottom"].filter((padding) => sets(line, padding)), "space kept above and below it as a border of the glass's black, which nothing clipped is drawn in").toEqual([]);
  });

  /**
   * What the review of the step that goes into the chain found at the
   * display: a module ringed in dashes, with the keyboard on it, showed its
   * dashes and not the keyboard's ring, the two rules weighing the same and
   * the dashes' coming later, so that a reader of the keyboard lost where it
   * was.
   */
  it("rings a module the keyboard is on with the keyboard's own ring, one ringed in dashes as it changes no answer too, and in dashes again once the keyboard leaves it", async () => {
    const sheet = document.createElement("style");
    sheet.textContent = display;
    document.head.append(sheet);
    const page = document.createElement("div");
    page.className = "app";
    const aside: Example = { title: "Aside", slug: "aside", about: "", text: "n = nights\nbars table: n\nkeep table: n" };
    const bench = new LcarsConsole({ kit, files: new FilesInBrowser(async () => ""), examples: [aside], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
    benches.push(bench);
    page.append(bench.element);
    document.body.replaceChildren(page);
    bench.wake();
    await settle();
    const keep = document.querySelector<HTMLElement>('.lc-module[data-node="keep"]')!;
    // Worked out anew each time: jsdom keeps the style it worked out until the page changes, and the keyboard moving is no change to it.
    const ring = () => {
      document.body.append("");
      document.body.lastChild?.remove();
      return getComputedStyle(keep).outline;
    };
    try {
      expect([keep.classList.contains("no-answer"), ring()], "ringed in dashes").toEqual([true, expect.stringContaining("dashed")]);
      // Tab brought the keyboard there: pressed where it was, and the keyboard moved on.
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
      keep.focus();
      expect([keep.matches(":focus-visible"), ring()], "the keyboard on it").toEqual([true, of(".app .lcars :focus-visible")["outline"]]);
      keep.blur();
      expect(ring(), "the keyboard gone").toContain("dashed");
    } finally {
      sheet.remove();
    }
  });

  /**
   * What the review of How is this worked out? found at the display on a
   * phone: the frame's rule that keeps its own button from being left filled
   * by a tap weighed more than the display's pad, so that the pad tapped was
   * left bare orange words, at the foot of a bracket every other button of
   * which is a pad.
   */
  it("leaves How is this worked out? as it was once a finger has tapped it, a pad of the display's at the display, and the frame's own button, not filled, on the canvas", async () => {
    const sheet = document.createElement("style");
    sheet.textContent = touched;
    document.head.append(sheet);
    const page = document.createElement("div");
    page.className = "app";
    const bench = new LcarsConsole({ kit, files: new FilesInBrowser(async () => ""), examples: [BARS], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
    benches.push(bench);
    const canvas = new BoardView({ turn: () => {}, find: () => {}, trace: () => {}, point: () => {}, pointHow: () => {}, rename: () => {}, undo: () => {}, redo: () => {} });
    canvas.show([], [{ node: "b", title: "Bars", painting: { html: "<svg></svg>" } }]);
    page.append(bench.element, canvas.element);
    document.body.replaceChildren(page);
    bench.wake();
    await settle();
    const [pad, own] = [bench.element.querySelector<HTMLElement>(".wb-how")!, canvas.element.querySelector<HTMLElement>(".wb-how")!];
    // Worked out anew each time: jsdom keeps the style it worked out until the page changes.
    const looks = (button: HTMLElement) => {
      document.body.append("");
      document.body.lastChild?.remove();
      const style = getComputedStyle(button);
      return { background: style.getPropertyValue("background"), color: style.getPropertyValue("color") };
    };
    try {
      const before = [looks(pad), looks(own)];
      expect(before, "a pad in its bracket's colour, with black words; and a button of the page's, not filled").toEqual([
        { background: expect.stringContaining("var(--lc-key"), color: expect.stringMatching(/^(#000|rgb\(0, 0, 0\))$/) },
        { background: "none", color: "var(--accent)" },
      ]);
      for (const button of [pad, own]) button.setAttribute("data-tapped", "");
      expect([looks(pad), looks(own)], "tapped").toEqual(before);
    } finally {
      sheet.remove();
    }
  });

  /**
   * What the review of New found on a phone: beside a blueprint of the
   * reader's own, the pen and Throw away, and the two answers to whether to
   * throw it away, were 21 pixels tall at the display and 30 on the canvas;
   * and where a new blueprint's data comes from was cut after two lines,
   * mid-sentence, at both, where nothing else says it.
   */
  it("gives a finger room, at the display and on the canvas, on the pen and Throw away of a blueprint of the reader's own and on the two answers to whether to throw it away; and says whole where each source's data comes from, where the page's blueprints are each said by the start of what they are about", async () => {
    const sheet = document.createElement("style");
    sheet.textContent = touched;
    document.head.append(sheet);
    try {
      const seen: Record<string, unknown> = {};
      for (const [name, make] of [["the display", (setting: ConstructorParameters<typeof LcarsConsole>[0]) => new LcarsConsole(setting)], ["the canvas", (setting: ConstructorParameters<typeof Workbench>[0]) => new Workbench(setting)]] as const) {
        const page = document.createElement("div");
        page.className = "app";
        const bench = make({ kit, files: new FilesInBrowser(async () => ""), examples: [EVERYTHING, BARS], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
        benches.push(bench as LcarsConsole);
        page.append(bench.element);
        document.body.replaceChildren(page);
        bench.wake();
        await settle();
        const press = (selector: string) => bench.element.querySelector<HTMLElement>(selector)!.click();
        const style = (selector: string, property: string) => [...bench.element.querySelectorAll(selector)].map((one) => getComputedStyle(one).getPropertyValue(property));
        press('button[title^="Full"]');
        press('button[title^="New:"]');
        const said = style(".wb-new li button span", "-webkit-line-clamp");
        press(".wb-new li button");
        press('button[title^="Open another"]');
        const tools = style(".wb-yours-tools button", "min-height");
        press(".wb-yours .wb-throw");
        seen[name] = { said: [...new Set(said)], page: [...new Set(style(".wb-examples > ul:not(.wb-yours) li button span", "-webkit-line-clamp"))], tools, asking: style(".wb-yours-tools button", "min-height") };
        bench.stop();
      }
      const finger = { said: ["none"], page: ["2"], tools: ["44px", "44px"], asking: ["44px", "44px"] };
      expect(seen).toEqual({ "the display": finger, "the canvas": finger });
    } finally {
      sheet.remove();
    }
  });

  /**
   * What the review of the step that put the menu of kinds in the part of
   * the canvas seen found: on a phone 320 pixels wide the menu, 18rem across,
   * was wider than the canvas, and its search and what a kind does ran past
   * the window's edge; and at the display, on any phone, wider than its
   * decks, where it ran off the window too. The menu stands 4 pixels clear
   * of each edge of what holds it, wherever it would run past the right one.
   */
  it("keeps the menu of kinds no wider than what it opens on, less 4 pixels each side, its borders counted, at the display and on the canvas", async () => {
    const sheet = document.createElement("style");
    sheet.textContent = touched;
    document.head.append(sheet);
    try {
      const seen: Record<string, unknown> = {};
      for (const [name, make, add] of [
        ["the display", (setting: ConstructorParameters<typeof LcarsConsole>[0]) => new LcarsConsole(setting), ".lc-key-add"],
        ["the canvas", (setting: ConstructorParameters<typeof Workbench>[0]) => new Workbench(setting), ".wb-add"],
      ] as const) {
        const page = document.createElement("div");
        page.className = "app";
        const bench = make({ kit, files: new FilesInBrowser(async () => ""), examples: [BARS], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
        benches.push(bench as LcarsConsole);
        page.append(bench.element);
        document.body.replaceChildren(page);
        bench.wake();
        await settle();
        bench.element.querySelector<HTMLElement>(add)!.click();
        const menu = getComputedStyle(bench.element.querySelector(".wb-menu")!);
        seen[name] = [menu.getPropertyValue("max-width"), menu.getPropertyValue("box-sizing")];
        bench.stop();
      }
      const whole = ["calc(100% - 8px)", "border-box"];
      expect(seen).toEqual({ "the display": whole, "the canvas": whole });
    } finally {
      sheet.remove();
    }
  });

  it("gives again every colour the blueprints give what flows and what a node is for, and none they no longer give, since its glass is black whatever the page's paper", () => {
    const given = setIn(read(BLUEPRINTS), "--bp-");
    const givenAgain = setIn(display, "--bp-");
    expect(
      { notGivenAgain: [...given].filter((name) => !givenAgain.has(name)), noLongerGiven: [...givenAgain].filter((name) => !given.has(name)) },
      "give the display's own value of each colour the blueprints give, in its stylesheets, and none they do not",
    ).toEqual({ notGivenAgain: [], noLongerGiven: [] });
    expect(given.size).toBeGreaterThan(10);
  });
});
