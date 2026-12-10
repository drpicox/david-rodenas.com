import { describe, expect, it } from "vitest";
import { aKit } from "../blueprint/aKit";
import { coreNodes } from "../blueprint/coreNodes";
import { coreTypes } from "../blueprint/coreTypes";
import { kitOf } from "../blueprint/kitOf";
import type { NodeKind } from "../blueprint/NodeKind";
import { kindsFor } from "./kindsFor";
import { workbenchSaid } from "./workbenchSaid";

const names = (query: string, kit = aKit) => kindsFor(kit, query).map((offer) => offer.kind.name);
/** A kind made for a test, which only its name, its title, its line and its own words tell apart. */
const made = (name: string, title: string, summary = "", words?: readonly string[]): NodeKind => ({ name, title, role: "source", shelf: "Test", summary, ...(words && { words }), inputs: [], outputs: [], run: () => ({}) });

describe("the kinds of node the menu offers", () => {
  it("are those whose title, name, shelf, line or own words hold every word typed", () => {
    expect(names("scat")).toEqual(["scatter"]);
    expect(names("line")[0]).toBe("lines");
    expect(names("the season")).toEqual(["season"]);
  });

  /**
   * What the readers who tried the blueprints looked for first, and found
   * nothing under: the page's own word for a step that keeps some rows, a
   * spreadsheet's for a picture, everyday speech's for a mean.
   */
  it("are found by the words a reader looks for them by, besides their titles: filter finds Keep rows, chart the pictures, average Group", () => {
    expect(names("filter")[0]).toBe("keep");
    expect(names("chart").slice(0, 2)).toEqual(["bars", "lines"]);
    expect(names("average")[0]).toBe("group");
    expect(names("pivot")).toEqual(["group"]);
  });

  it("are found, first, by each word the help gives as a reader's own", () => {
    const line = new Map<string, string>(workbenchSaid.help).get("Double-click, or the space bar,") ?? "";
    const examples = /— (.+)\.$/.exec(line)?.[1]?.split(", ") ?? [];
    expect(examples.map((word) => names(word)[0])).toEqual(["keep", "bars", "group"]);
  });

  it("are found by a word typed in the plural as by the word, and by the start of one still being typed", () => {
    expect(names("filters")[0]).toBe("keep");
    expect(names("charts").slice(0, 2)).toEqual(["bars", "lines"]);
    expect(names("filt")[0]).toBe("keep");
  });

  /** A plural made with -es or -ies is still the word, and a plural is never the start of a longer word: the bars of a chart are not Barcelona. */
  it("are found by a plural in -es or -ies as by the word, the kinds it names before those whose line says it, but never by a plural's word as the start of another: matches finds Join, cities a kind looked for by city, bars no Barcelona", () => {
    const towns = made("towns", "Towns", "The people of each one.", ["city"]);
    const people = made("people", "People", "How many live in each city.");
    const barcelona = made("barcelona-years", "Barcelona since 1780", "Barcelona's mean temperature year by year since 1780.");
    const kit = kitOf([...coreNodes, people, towns, barcelona], coreTypes);
    expect(names("matches")[0]).toBe("join");
    expect(names("cities", kit)).toEqual(["towns", "people"]);
    expect(names("bars", kit)).not.toContain("barcelona-years");
  });

  it("put a kind a plural typed names, in the singular, before one whose line says the plural itself: filters is Keep rows before a sieve of what filters let through", () => {
    const kit = kitOf([made("sieve", "Sieve", "What filters let through."), ...coreNodes], coreTypes);
    expect(names("filters", kit).slice(0, 2)).toEqual(["keep", "sieve"]);
  });

  it("put first, of several words typed, the kind they name most between them: trend of the years is Trend, before a kind whose line merely says each", () => {
    const kit = kitOf([made("steepness", "Steepness", "How steep the trend of the years is."), ...coreNodes], coreTypes);
    expect(names("trend of the years", kit).slice(0, 2)).toEqual(["trend", "steepness"]);
  });

  it("look for a word that is no plural whole, and take a short one that ends in s for no plural: note is not what is not, yes not the years, its not it", () => {
    const kind = (name: string, summary: string): NodeKind => ({ name, title: name, role: "step", shelf: "Tables", summary, inputs: [], outputs: [], run: () => ({}) });
    const kit = kitOf([kind("memo", "A note beside it."), kind("blank", "Keeps what is not empty."), kind("answer", "Says yes or no."), kind("tally", "Counts the years."), kind("parts", "Lists its parts.")], coreTypes);
    expect(names("note", kit)).toEqual(["memo"]);
    expect(names("yes", kit)).toEqual(["answer"]);
    expect(names("its", kit)).toEqual(["parts"]);
  });

  it("put those a word typed names before those whose line merely uses it: a picture is Bars before it is a dial on the board above the pictures", () => {
    const found = names("picture");
    expect(found.slice(0, 4)).toEqual(["bars", "lines", "scatter", "heatmap"]);
    expect(found.indexOf("dial")).toBeGreaterThan(3);
    expect(names("sum")[0]).toBe("group");
  });

  /**
   * What a reader who typed the first letters of a kind's own title was
   * offered first: sea, then Enter, added the season taken out, whose title
   * only begins with it, rather than the sea; number, Your numbers.
   */
  it("put a kind a word typed names whole before one with a name the word only begins: sea is the sea, not the season taken out; number the Number, not Your numbers", () => {
    const kit = kitOf([...coreNodes, made("sea-months", "Sea by month", "The temperature of the sea's surface, month by month.")], coreTypes);
    expect(names("sea", kit).slice(0, 2)).toEqual(["sea-months", "season"]);
    expect(names("number").slice(0, 2)).toEqual(["readout", "your-data"]);
  });

  it("put a kind first by the name the text of a blueprint writes it by, before one whose line only says it: readout is the Number", () => {
    const kit = kitOf([made("board", "Board", "Shows a readout of each number."), ...coreNodes], coreTypes);
    expect(names("readout", kit).slice(0, 2)).toEqual(["readout", "board"]);
  });

  /** Typed as a title is written, with an apostrophe or a comma, a word is split where the title's is. */
  it("split what is typed where a title is split, at whatever is no letter nor figure: barcelona's is Barcelona's rain, and a title typed whole, comma and all, is that kind", () => {
    const years = made("barcelona-years", "Barcelona since 1780", "Barcelona's mean temperature year by year since 1780: the mean of each year's twelve months.");
    const rain = made("barcelona-rain", "Barcelona's rain since 1786", "Barcelona's rain year by year since 1786.");
    const months = made("barcelona-months", "Barcelona since 1780, by month", "Barcelona month by month, since 1780.");
    const kit = kitOf([years, rain, months], coreTypes);
    expect(names("barcelona's", kit)[0]).toBe("barcelona-rain");
    expect(names("barcelona since 1780, by month", kit)[0]).toBe("barcelona-months");
    expect(names("heat-map")[0]).toBe("heatmap");
  });

  it("put those a word names alike in the order of the kit, which lists the kinds every blueprint has before a feature's: a filter of rows before a filter of things, whichever has the word in its title", () => {
    const things: NodeKind = { name: "only-things", title: "Only some things", role: "step", shelf: "Things", summary: "Only the things whose name is as asked.", words: ["filter"], inputs: [], outputs: [], run: () => ({}) };
    const kit = kitOf([...coreNodes, things], coreTypes);
    expect(names("filter", kit).slice(0, 2)).toEqual(["keep", "only-things"]);
    expect(names("only", kit).slice(0, 2)).toEqual(["keep", "only-things"]);
  });

  it("are, for a wire being dragged out of an output, only those it could go into, with the pin it would", () => {
    const offers = kindsFor(aKit, "", { type: "table", side: "output" });
    expect(offers.find((offer) => offer.kind.name === "join")?.pin).toBe("left");
    expect(offers.some((offer) => offer.kind.name === "readout")).toBe(false);
    expect(offers.some((offer) => offer.kind.name === "nights")).toBe(false);
    expect(kindsFor(aKit, "", { type: "number", side: "output" }).some((offer) => offer.kind.name === "dial")).toBe(false);
    expect(kindsFor(aKit, "filter", { type: "table", side: "output" }).map((offer) => [offer.kind.name, offer.pin])[0]).toEqual(["keep", "table"]);
  });

  it("are, for a wire being dragged out of an input, only those whose output could feed it", () => {
    const offers = kindsFor(aKit, "", { type: "number", side: "input" });
    expect(offers.map((offer) => [offer.kind.name, offer.pin])).toContainEqual(["dial", "value"]);
    expect(offers.map((offer) => [offer.kind.name, offer.pin])).toContainEqual(["correlation", "r"]);
    expect(offers.some((offer) => offer.kind.name === "keep")).toBe(false);
  });
});
