import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Blueprint, PlacedNode } from "../../blueprint/Blueprint";
import { parseBlueprint } from "../../blueprint/text/parseBlueprint";
import type { Resolved } from "../../blueprint/run/resolvedEditor";
import { sentenceOf } from "../../blueprint/sentences/sentenceOf";
import type { Vocabulary } from "../../plugin/Vocabulary";
import { editSaid, type Naming } from "./editSaid";
import { workbenchSaid } from "./workbenchSaid";

/** A blueprint as its text writes it, each node where the text says it stands. */
const blueprintOf = (text: string): Blueprint => parseBlueprint(text, aKit).blueprint;

/** The stations a dial of the board chooses among, by their names. */
const STATIONS: Resolved = { kind: "choice", choices: [{ value: "WU", label: "Badalona" }, { value: "X4", label: "el Raval" }] };

/** The tests a filter chooses among, in their own words. */
const TESTS: Resolved = { kind: "choice", choices: [{ value: "equals", label: "equals" }, { value: "at-least", label: "is at least" }] };

/**
 * How a bench names a node and a value written on it: by its title, or its
 * kind's; a dial by its name and what it is set to, as the board says it; a
 * filter's test by the words of the list it is chosen from. It says no step
 * by a sentence, as a bench says a step whose kind has none of its own.
 */
const naming: Naming = {
  title: (node: PlacedNode) => node.title ?? aKit.kinds.get(node.kind)?.title ?? node.kind,
  dial: (node: PlacedNode) => node.kind === "dial",
  input: (_, node: PlacedNode, pin: string) => {
    if (node.kind === "dial") return { label: node.title ?? "dial", editor: STATIONS };
    if (pin === "is") return { label: pin, editor: TESTS, listed: true };
    return { label: pin, editor: { kind: "text" } };
  },
  sentence: () => undefined,
};

/** The words of the tests a filter chooses among, as its sentence says them. */
const TEST_WORDS: Readonly<Record<string, string>> = { equals: "equals", "at-least": "is at least" };

/**
 * The same bench, saying a step by its kind's own sentence, each blank
 * holding what is written on it, a test by its words, or else what the step
 * settled on when it last ran: a filter's column and test, the table it is
 * handed; nothing of a step that has not run, its file on its way.
 */
const sentenced = (settled: Readonly<Record<string, string>> = { column: "year", is: "equals", table: "Nights" }): Naming => ({
  ...naming,
  sentence: (_, node) => {
    const kind = aKit.kinds.get(node.kind);
    if (kind?.sentence === undefined) return undefined;
    const held = (pin: string) => {
      const value = node.values[pin];
      return value === undefined ? (settled[pin] ?? "") : pin === "is" ? (TEST_WORDS[String(value)] ?? String(value)) : String(value);
    };
    return sentenceOf(kind.sentence, Object.fromEntries(kind.inputs.map((pin) => [pin.name, held(pin.name)])));
  },
});

const said = (before: string, after: string, words = workbenchSaid.edit) => editSaid(blueprintOf(before), blueprintOf(after), naming, words);

const NIGHTS = ['place = dial "Station" value: WU @ 0 0', "n = nights place: place @ 200 0", 'bars "Nights a year" table: n @ 400 0'].join("\n");

/** Other words for the parts of a blueprint, as a feature may bring them. */
const BOXES: Vocabulary = {
  node: { a: "a box", one: "box", many: "boxes" },
  input: { a: "a setting", one: "setting", many: "settings" },
  output: { a: "an answer", one: "answer", many: "answers" },
  pin: { a: "a dot", one: "dot", many: "dots" },
  wire: { a: "a connection", one: "connection", many: "connections", verb: "connect", done: "connected", from: "to", into: "to", outOf: "from" },
  dial: { a: "a setting", one: "setting", many: "settings", verb: "set", does: "sets", done: "set", asNode: "a Setting box" },
  canvas: { one: "drawing", the: "the drawing", on: "in the drawing" },
  board: { one: "answers", the: "the answers", on: "among the answers" },
};

describe("an edit in words, as Undo names what it would take back", () => {
  it("says a dial set by its name and what it is set to, as the board says it: a station by its name, not its code", () => {
    expect(said(NIGHTS, NIGHTS.replace("value: WU", "value: X4"))).toBe("Station set to el Raval");
  });

  it("says a value written on a node by the node's title, then each value written as its row shows it: one typed, after what its input is called; one chosen from a list, as the list says it", () => {
    const keep = "n = nights @ 0 0\nsome = keep table: n column: year is: at-least value: 2007 @ 200 0";
    expect(said(keep, keep.replace("value: 2007", "value: 2015"))).toBe("Keep rows: value 2015");
    expect(said(keep, keep.replace("is: at-least", "is: equals"))).toBe("Keep rows: equals");
    expect(said(keep, keep.replace("column: year is: at-least value: 2007", "column: nights is: equals value: 12")), "several written at once, as a filter given another column writes them").toBe("Keep rows: column nights, equals, value 12");
    expect(said(keep, keep.replace(" value: 2007", "")), "a value rubbed out").toBe("Keep rows: value cleared");
    expect(said(NIGHTS, NIGHTS.replace("n = nights place: place", "n = nights place: place from: 2010").replace('dial "Station" value: WU', 'dial "Station" value: X4')), "on two nodes at once").toBe("Station set to el Raval; Nights: from 2010");
  });

  /** What the review of the blueprints' words found: Undo: Keep rows: value 2015, where the step itself read Keep the rows where year is at least 2015. */
  it("says a value written on a step whose kind has a sentence of its own by the parts of that sentence that hold what changed, as the step now reads: after its title where it has one of its own, or where they are not where the sentence begins", () => {
    const keep = "n = nights @ 0 0\nsome = keep table: n column: year is: at-least value: 2007 @ 200 0";
    const by = (before: string, after: string, settled?: Readonly<Record<string, string>>) => editSaid(blueprintOf(before), blueprintOf(after), sentenced(settled), workbenchSaid.edit);
    expect(by(keep, keep.replace("value: 2007", "value: 2015"))).toBe("Keep the rows where year is at least 2015");
    expect(by(keep, keep.replace("is: at-least", "is: equals")), "its test chosen").toBe("Keep the rows where year equals 2007");
    expect(by(keep, keep.replace("column: year is: at-least value: 2007", "column: nights is: equals value: 12")), "several written at once, as a filter given another column writes them").toBe("Keep the rows where nights equals 12");
    const named = keep.replace("keep table", 'keep "Only some years" table');
    expect(by(named, named.replace("value: 2007", "value: 2015")), "a step with a title of its own").toBe("Only some years: keep the rows where year is at least 2015");
    const bars = "n = nights @ 0 0\nb = bars table: n x: year y: nights @ 200 0";
    expect(by(bars, bars.replace("y: nights", 'y: nights caption: "Hot nights"')), "a later part of its sentence").toBe("Bars: captioned Hot nights");
    expect(by(bars, bars.replace("x: year y: nights", 'x: nights y: nights caption: "Hot nights"')), "two parts of it, as it reads them").toBe("Draw a bar for each nights, captioned Hot nights");
    expect(by(bars, bars.replace("y: nights", 'y: nights caption: "the change along the straight line fitted through the whole years"')), "a long one by its first words").toBe("Bars: captioned the change along the straight line…");
    expect(by(NIGHTS, NIGHTS.replace("n = nights place: place", "n = nights place: place from: 2010").replace('dial "Station" value: WU', 'dial "Station" value: X4')), "on two nodes at once, one a dial").toBe("Station set to el Raval; Nights: from 2010");
  });

  it("says a value written on a step by its row's words where its sentence would say it badly: rubbed out, or where a part of it holds nothing yet", () => {
    const keep = "n = nights @ 0 0\nsome = keep table: n column: year is: at-least value: 2007 @ 200 0";
    const by = (before: string, after: string, settled?: Readonly<Record<string, string>>) => editSaid(blueprintOf(before), blueprintOf(after), sentenced(settled), workbenchSaid.edit);
    expect(by(keep, keep.replace(" value: 2007", "")), "a value rubbed out").toBe("Keep rows: value cleared");
    const unset = "n = nights @ 0 0\nsome = keep table: n @ 200 0";
    expect(by(unset, unset.replace("table: n", "table: n value: 2015"), { table: "Nights" }), "its column not known yet, its file on its way").toBe("Keep rows: value 2015");
  });

  it("says a value too long to read at a glance: in a box of several lines, by how many lines it has; in a field of one, by its first words, on one line, as the field shows them", () => {
    const as = (value: string, editor: Resolved) => editSaid(blueprintOf("n = nights @ 0 0"), { nodes: [{ id: "n", kind: "nights", x: 0, y: 0, values: { note: value } }], wires: [] }, { ...naming, input: () => ({ label: "note", editor }) }, workbenchSaid.edit);
    expect(as("year, value\n2021, 3\n2022, 5\n", { kind: "text", lines: 5, pasted: true })).toBe("Nights: note of 3 lines");
    expect(as("the change along the straight line fitted through the whole years", { kind: "text" })).toBe("Nights: note the change along the straight line…");
    expect(as("Faint: not measured whole.\nThe line.", { kind: "text" }), "written on two lines, in the text, where its field holds one").toBe("Nights: note Faint: not measured whole. The line.");
  });

  it("says a node added by its title, and what it is wired from or into; one put into a chain, after what it follows, whatever read that reading it", () => {
    expect(said(NIGHTS, `${NIGHTS}\ntrend = trend table: n y: nights @ 400 200`)).toBe("Trend added, wired from Nights");
    expect(said(NIGHTS, `${NIGHTS}\nlater = nights @ 0 400`)).toBe("Nights added");
    expect(said("bars table: n @ 400 0\nn = nights @ 0 0", "bars table: n @ 400 0\nn = nights @ 0 0\nm = nights @ 0 200\nb2 = bars table: m @ 400 200"), "several").toBe("Nights and Bars added");
    const chain = NIGHTS.replace('bars "Nights a year" table: n', 'bars "Nights a year" table: k').concat("\nk = keep table: n @ 300 0");
    expect(said(NIGHTS, chain)).toBe("Keep rows put after Nights");
    const fed = "t = trend table: n y: nights @ 400 0\nn = nights @ 0 0";
    expect(said("t = trend y: nights @ 400 0", fed), "a node added to feed one that was there").toBe("Nights added, wired into Trend");
  });

  it("says a dial put on the board by what it is called, and, called as the input it turns is, as ◉ calls it, by the node that input is on too", () => {
    expect(said("n = nights @ 0 0", 'n = nights place: d @ 0 0\nd = dial "Station" value: WU @ -200 0')).toBe("Station put on the board");
    expect(said("n = nights @ 0 0", 'n = nights place: d @ 0 0\nd = dial "place" value: WU @ -200 0')).toBe("place of Nights put on the board");
  });

  it("says nodes taken out by their titles, and many by how many", () => {
    expect(said(NIGHTS, NIGHTS.replace(/\nbars .*$/, ""))).toBe("Nights a year taken out");
    expect(said(NIGHTS, "")).toBe("Station, Nights and Nights a year taken out");
    expect(said(`${NIGHTS}\nm = nights @ 0 300`, "")).toBe("4 nodes taken out");
  });

  it("says a wire drawn by what it joins, and one taken away by what it went into", () => {
    const two = "n = nights @ 0 0\nm = nights @ 0 200\nbars table: n @ 400 0";
    expect(said(two, two.replace("table: n", "table: m"))).toBe("Nights wired into Bars");
    expect(said(two, two.replace(" table: n", ""))).toBe("wire into Bars taken away");
    expect(said(`${two}\nt = trend table: n y: nights @ 400 200`, `${two.replace(" table: n", "")}\nt = trend y: nights @ 400 200`)).toBe("2 wires taken away");
  });

  it("says a node renamed, and nodes moved, where nothing else changed", () => {
    expect(said(NIGHTS, NIGHTS.replace('"Nights a year"', '"Each year"'))).toBe("Nights a year renamed Each year");
    expect(said(NIGHTS, NIGHTS.replace("@ 400 0", "@ 420 40"))).toBe("Nights a year moved");
    expect(said(NIGHTS, NIGHTS.replace("@ 400 0", "@ 420 40").replace("@ 200 0", "@ 220 40"))).toBe("Nights and Nights a year moved");
  });

  it("says nodes put in another order, as text applied with its lines moved puts them, where nothing else changed: the board shows its pictures in that order", () => {
    const two = 'n = nights @ 0 0\na = bars "First" table: n @ 400 0\nb = bars "Second" table: n @ 400 200';
    const swapped = 'n = nights @ 0 0\nb = bars "Second" table: n @ 400 200\na = bars "First" table: n @ 400 0';
    expect(said(two, swapped)).toBe("Second put in another order");
    const three = `${two}\nt = trend table: n y: nights @ 400 400\nr = readout "Each decade" value: t @ 600 400`;
    const last = 'n = nights @ 0 0\nb = bars "Second" table: n @ 400 200\nt = trend table: n y: nights @ 400 400\nr = readout "Each decade" value: t @ 600 400\na = bars "First" table: n @ 400 0';
    expect(said(three, last), "one line moved, past several: the one moved").toBe("First put in another order");
  });

  it("says nothing of a blueprint that is as it was", () => {
    expect(said(NIGHTS, NIGHTS)).toBe("");
  });

  it("names the parts of a blueprint in the words it is told", () => {
    const plain = workbenchSaid.in(BOXES).edit;
    const two = "n = nights @ 0 0\nm = nights @ 0 200\nbars table: n @ 400 0";
    expect(said(two, two.replace("table: n", "table: m"), plain)).toBe("Nights connected to Bars");
    expect(said(two, two.replace(" table: n", ""), plain)).toBe("connection to Bars taken away");
    expect(said("n = nights @ 0 0", 'n = nights place: d @ 0 0\nd = dial "Station" value: WU @ -200 0', plain)).toBe("Station put among the answers");
    expect(said(`${NIGHTS}\nm = nights @ 0 300`, "", plain)).toBe("4 boxes taken out");
    expect(said("n = nights @ 0 0", 'n = nights place: d @ 0 0\nd = dial "place" value: WU @ -200 0', plain)).toBe("place of Nights put among the answers");
  });
});
