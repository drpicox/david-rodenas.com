import { describe, expect, it } from "vitest";
import { aKit } from "../blueprint/aKit";
import { coreNodes } from "../blueprint/coreNodes";
import { coreTypes } from "../blueprint/coreTypes";
import { kitOf } from "../blueprint/kitOf";
import type { NodeKind } from "../blueprint/NodeKind";
import { kindsFor } from "./kindsFor";
import { workbenchSaid } from "./workbenchSaid";

const names = (query: string, kit = aKit) => kindsFor(kit, query).map((offer) => offer.kind.name);

describe("the kinds of node the menu offers", () => {
  it("are those with every word typed, titles beginning with them first", () => {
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

  it("look for a word that is no plural whole, and take a short one that ends in s for no plural: note is not what is not, yes not the years", () => {
    const kind = (name: string, summary: string): NodeKind => ({ name, title: name, role: "step", shelf: "Tables", summary, inputs: [], outputs: [], run: () => ({}) });
    const kit = kitOf([kind("memo", "A note beside it."), kind("blank", "Keeps what is not empty."), kind("answer", "Says yes or no."), kind("tally", "Counts the years.")], coreTypes);
    expect(names("note", kit)).toEqual(["memo"]);
    expect(names("yes", kit)).toEqual(["answer"]);
  });

  it("put those a word typed names before those whose line merely uses it: a picture is Bars before it is a dial on the board above the pictures", () => {
    const found = names("picture");
    expect(found.slice(0, 4)).toEqual(["bars", "lines", "scatter", "heatmap"]);
    expect(found.indexOf("dial")).toBeGreaterThan(3);
    expect(names("sum")[0]).toBe("group");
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
