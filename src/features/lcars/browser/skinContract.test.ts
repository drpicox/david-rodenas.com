// @vitest-environment jsdom
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import type { Example } from "../../../platform/blueprint/examplesOf";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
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

// In a page made by jsdom, import.meta.url is the page's address: the folders are found from this file's own.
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

const selectorsOf = (css: string) =>
  [...css.matchAll(/([^{};]+)\{/g)].map((found) => (found[1] ?? "").trim()).filter((selector) => !selector.startsWith("@") && !/^(from|to|[\d.]+%)$/.test(selector));
/** The frame's classes a stylesheet's selectors name: the workbench's, wb-, and the blueprints', bp-. */
const frameClassesOf = (css: string) => new Set(selectorsOf(css).flatMap((selector) => [...selector.matchAll(/\.((?:wb|bp)-[\w-]+)/g)].map((found) => found[1] ?? "")));
const setIn = (css: string, prefix: string) => new Set([...css.matchAll(new RegExp(`(${prefix}[\\w-]+)\\s*:`, "g"))].map((found) => found[1] ?? ""));
const readIn = (css: string, prefix: string) => new Set([...css.matchAll(new RegExp(`var\\(\\s*(${prefix}[\\w-]+)`, "g"))].map((found) => found[1] ?? ""));

const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
/** A dial a slider turns, a table, a column that says what it is, a picture, a table and a figure painted, and a picture with nothing to paint. */
const EVERYTHING: Example = {
  title: "Everything",
  slug: "everything",
  about: "",
  text: [
    'from = dial "From" value: 2000',
    "n = nights from: from",
    'f = formula table: n name: twice formula: "nights * 2"',
    'bars "Nights a year" table: n',
    'show-table "The nights" table: f',
    'readout "One" value: 1',
    'bars "Nothing yet"',
  ].join("\n"),
};
const BARS: Example = { title: "Bars", slug: "bars", about: "", text: "m = nights\nbars table: m" };

/** The display with a blueprint on it, opened as a reader opens it, and every class and property written on anything it showed on the way. */
async function shown(): Promise<{ classes: Set<string>; properties: Set<string> }> {
  const bench = new LcarsConsole({ kit: aKit, files: new FilesInBrowser(async () => ""), examples: [EVERYTHING, BARS], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
  document.body.replaceChildren(bench.element);
  bench.wake();
  await settle();
  const classes = new Set<string>();
  const properties = new Set<string>();
  const look = () => {
    for (const element of document.querySelectorAll<HTMLElement>("*")) {
      for (const name of element.classList) classes.add(name);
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
  press('.lc-module[data-node="f"]');
  press('button[title^="Add a"]');
  key("ArrowDown");
  key("Escape");
  press('button[title^="Open another"]');
  key("Escape");
  press('button[title^="The blueprint as text"]');
  key("Escape");
  press('button[title^="How"]');
  return { classes, properties };
}

describe("the display's look, and the frame it restyles", () => {
  beforeEach(() => {
    // jsdom lays nothing out, so it has nowhere to scroll to.
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Element.prototype.scrollIntoView ??= () => {};
  });
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it("restyles only classes of the frame the display shows: on its board, in the menu of kinds, the page's blueprints, the text, the help, or a look at what a module gives", async () => {
    const { classes } = await shown();
    const restyled = [...frameClassesOf(display)];
    expect(restyled.filter((name) => !classes.has(name)), "classes the display's stylesheets restyle and nothing shows").toEqual([]);
    expect(restyled.length).toBeGreaterThan(20);
  });

  it("gives again every colour the blueprints give what flows and what a node is for, and none they no longer give, since its glass is black whatever the page's paper", () => {
    const given = setIn(read(BLUEPRINTS), "--bp-");
    const givenAgain = setIn(display, "--bp-");
    expect({ notGivenAgain: [...given].filter((name) => !givenAgain.has(name)), noLongerGiven: [...givenAgain].filter((name) => !given.has(name)) }).toEqual({ notGivenAgain: [], noLongerGiven: [] });
    expect(given.size).toBeGreaterThan(10);
  });

  it("reads no property of its own that nothing sets, and none set twice: its stylesheets set its colours and its spacing, the console each size of SCHEMATIC, the schematic where the flow has come on each conduit", async () => {
    const { properties } = await shown();
    const wanted = readIn(display, "--lc-");
    const bySheets = setIn(display, "--lc-");
    const onTheDisplay = new Set([...properties].filter((name) => name.startsWith("--lc-")));
    expect({
      setByNothing: [...wanted].filter((name) => !bySheets.has(name) && !onTheDisplay.has(name)),
      // An inline property wins over any rule, so the stylesheets' own would never be seen.
      setTwice: [...onTheDisplay].filter((name) => bySheets.has(name)),
    }).toEqual({ setByNothing: [], setTwice: [] });
    expect([...onTheDisplay]).toEqual(expect.arrayContaining(["--lc-pad", "--lc-step", "--lc-from"]));
  });
});
