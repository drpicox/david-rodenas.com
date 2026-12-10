import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { Blueprint, PlacedNode } from "../platform/blueprint/Blueprint";
import { evaluateBlueprint } from "../platform/blueprint/evaluateBlueprint";
import type { Evaluation } from "../platform/blueprint/Evaluation";
import { examplesOf } from "../platform/blueprint/examplesOf";
import type { InputPin } from "../platform/blueprint/NodeKind";
import { numberSaid } from "../platform/blueprint/numberSaid";
import { parseBlueprint } from "../platform/blueprint/parseBlueprint";
import { resolvedEditor } from "../platform/blueprint/resolvedEditor";
import { type SentencePart, sentenceOf } from "../platform/blueprint/sentenceOf";
import { sentenceTemplateOf } from "../platform/blueprint/sentenceTemplateOf";
import type { Table } from "../platform/blueprint/Table";
import { blueprintKitOf } from "../platform/plugin/blueprintKitOf";
import { allFeatures } from "./allFeatures";

const ROOT = new URL("../..", import.meta.url).pathname;
const read = (path: string) => readFileSync(join(ROOT, "public", path), "utf8");
const kit = blueprintKitOf(allFeatures);

/** Every page of the site, as its markdown. */
function pagesIn(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return pagesIn(path);
    return entry.name.endsWith(".md") ? [readFileSync(path, "utf8")] : [];
  });
}

/** An example of a blueprint a page writes, and where each of its nodes stands once it has run. */
interface Ran {
  readonly title: string;
  readonly blueprint: Blueprint;
  readonly results: Evaluation;
}

/** A blueprint written as a page writes one, run as the build runs it, on the files the site serves. */
function ran(title: string, text: string): Ran {
  const { blueprint } = parseBlueprint(text, kit);
  return { title, blueprint, results: evaluateBlueprint(blueprint, kit, { read }) };
}

/** Every example of every blueprint a page writes. */
const everyExample = (): Ran[] =>
  pagesIn(join(ROOT, "content"))
    .flatMap((page) => [...page.matchAll(/^```::blueprint\n([\s\S]*?)^```/gm)].flatMap(([, source = ""]) => examplesOf(source)))
    .map((example) => ran(example.title, example.text));
let examples: readonly Ran[] = [];

/** Blueprints of kinds on trial that no page writes yet, so that what a sentence of theirs says is held of what they give too. */
const TRIALS = [{ title: "Two times of a working day", text: "hours = no2-hours station: 17079003 days: workdays years: each\nparts = day-parts table: hours value: no2" }];
let trials: readonly Ran[] = [];

/** A value as a reader reads it on a step: the name of a choice, the two ends of a stretch, a number as a picture says it, a yes by its label and a no by nothing, words on one line. */
function said(value: unknown, node: PlacedNode, pin: InputPin, results: Evaluation): string {
  if (typeof value === "boolean") return value ? pin.label : "";
  const editor = resolvedEditor(node, pin, kit, read, results);
  if (editor.kind === "choice") return editor.choices.find((choice) => choice.value === String(value))?.label ?? String(value);
  if (editor.kind === "span") return String(value).trim().split(/\s+/).join(" and ");
  if (typeof value === "number") return editor.kind === "number" && editor.show ? editor.show(value) : numberSaid(value);
  return String(value).replace(/\s+/g, " ").trim();
}

/**
 * What an input of a node holds once the blueprint has run, said: what it
 * was handed, written or brought, or what it settled on itself; and, where
 * a wire brings what no hand writes — a table, a line — the step it comes
 * from, by the name a reader sees it by.
 */
function heldBy(node: PlacedNode, pin: InputPin, blueprint: Blueprint, results: Evaluation): string {
  const wire = blueprint.wires.find((each) => each.to.node === node.id && each.to.pin === pin.name);
  if (wire && kit.types.get(pin.type)?.writable !== true) {
    const from = blueprint.nodes.find((each) => each.id === wire.from.node);
    return from?.title ?? kit.kinds.get(from?.kind ?? "")?.title ?? wire.from.node;
  }
  const result = results.get(node.id);
  const value = result?.state === "done" ? (result.inputs[pin.name] ?? result.settled[pin.name]) : undefined;
  return value === undefined ? "" : said(value, node, pin, results);
}

/** The parts of a node's sentence, each blank filled with what its input holds. */
function partsOf(node: PlacedNode, blueprint: Blueprint, results: Evaluation): SentencePart[] {
  const kind = kit.kinds.get(node.kind);
  if (!kind) throw new Error(`no kind ${node.kind}`);
  return sentenceOf(sentenceTemplateOf(kind, kit.types), Object.fromEntries(kind.inputs.map((pin) => [pin.name, heldBy(node, pin, blueprint, results)])));
}

/** A sentence as it reads: its words, what each blank holds, and the parts in brackets that are said. */
const textOf = (parts: readonly SentencePart[]): string => parts.map((part) => ("words" in part ? part.words : "blank" in part ? part.holds : part.said ? textOf(part.run) : "")).join("");

/** The blanks a sentence says, in its brackets too where they are said. */
const saidBlanksOf = (parts: readonly SentencePart[]): Extract<SentencePart, { blank: string }>[] =>
  parts.flatMap((part) => ("blank" in part ? [part] : "run" in part && part.said ? saidBlanksOf(part.run) : []));

/** Every step of an example, said, by its name in the blueprint's text. */
function stepsOf(title: string): Record<string, string> {
  const example = examples.find((each) => each.title === title);
  if (!example) throw new Error(`no page writes a blueprint called ${title}`);
  return Object.fromEntries(example.blueprint.nodes.map((node) => [node.id, textOf(partsOf(node, example.blueprint, example.results))]));
}

/**
 * A bench that lists a blueprint as steps says each in its kind's sentence,
 * every blank filled with what the step holds. Written once for a kind, a
 * sentence is read with whatever any page writes: it has to read as a
 * sentence with all of it.
 */
describe("the steps of every blueprint a page writes, each said in its kind's sentence", () => {
  // Running every blueprint of the site is the build's own work: under the coverage the deploy counts, on a machine not this one, it takes longer than a test is given by default.
  beforeAll(() => {
    examples = everyExample();
    trials = TRIALS.map(({ title, text }) => ran(title, text));
  }, 60_000);

  it("read as plain sentences, every blank filled with what the step holds once it has run: a capital first, no brace or bracket left, no two spaces, no space before a stop or a comma, and nothing left blank", () => {
    expect(examples.length).toBeGreaterThan(20);
    const unread = examples.flatMap(({ title, blueprint, results }) =>
      blueprint.nodes.flatMap((node) => {
        const parts = partsOf(node, blueprint, results);
        const text = textOf(parts);
        const blank = saidBlanksOf(parts).some((part) => part.holds.trim() === "");
        return /^\p{Lu}/u.test(text) && !/[{}[\]]|\s\s|\s[,.;:]|\s$/.test(text) && !blank ? [] : [`${title}, ${node.id}: ${text}`];
      }),
    );
    expect(unread).toEqual([]);
  });

  it("are, wherever a page names a kind of step, a sentence written for it, rather than its title and labels: all but a dial's, which turns a step from the board, and a program's, which is its page's own", () => {
    const programs = new Set(allFeatures.flatMap((feature) => feature.programs ?? []).map((program) => program.name));
    const named = new Set(examples.flatMap(({ blueprint }) => blueprint.nodes.map((node) => node.kind)));
    const unwritten = [...named].filter((name) => kit.kinds.get(name)?.sentence === undefined && kit.kinds.get(name)?.role !== "dial" && !programs.has(name));
    expect(unwritten).toEqual([]);
  });

  /**
   * A sentence that says what each row a step gives is — month by month, a
   * row a commit — is read as the grain of the table under it: a reader
   * told day by day looks for a row a day.
   */
  it("say what each row they give is, where they say it, as it is: a step said to give its rows month by month gives a row a month", () => {
    const checked = new Set<string>();
    const astray = [...examples, ...trials].flatMap(({ title, blueprint, results }) =>
      blueprint.nodes.flatMap((node) => {
        const kind = kit.kinds.get(node.kind);
        const grain = kind && /\b(\p{L}+) by \1\b/u.exec(sentenceTemplateOf(kind, kit.types).replace(/\{[^}]*\}/g, " "))?.[1];
        if (!grain) return [];
        checked.add(node.kind);
        const result = results.get(node.id);
        const tables = result?.state === "done" ? Object.values(result.outputs).filter((output): output is Table => typeof output === "object" && output !== null && "columns" in output) : [];
        return tables.some((table) => table.columns.some((column) => column.key === true && column.name === grain)) ? [] : [`${title}, ${node.id}: ${grain} by ${grain}, giving ${tables.map((table) => table.columns.filter((column) => column.key).map((column) => column.name).join(" ")).join("; ") || "nothing"}`];
      }),
    );
    expect(astray).toEqual([]);
    expect([...checked]).toEqual(expect.arrayContaining(["weather-months", "no2-hours", "sea-days", "day-parts"]));
  });

  // The figure is the data's, and moves when a year ends whole: the words around it are the sentence's.
  it("say the first example's steps as a reader would: the nights counted, the whole years kept, the line fitted, the bars drawn and the change shown", () => {
    expect(stepsOf("Nights that do not cool")).toMatchObject({
      days: "Count the torrid nights each year at Badalona - Museu",
      whole: "Keep the rows where whole equals yes",
      trend: "Fit a straight line through days along year",
      bars: "Draw a bar for each year, as tall as days, faint unless whole, with the fitted line from Trend where they stand one year after another",
      readout: expect.stringMatching(/^Show −?\d+(\.\d+)? days, the change along the straight line fitted through the whole years$/),
    });
  });

  it("say the steps a reader changed the method in, in One season: the season kept, a row made of each year, its mean night through it, and the straight line fitted through it drawn over it", () => {
    expect(stepsOf("One season, year by year")).toMatchObject({
      months: "Take the weather at Barcelona - el Raval, month by month",
      only: "Keep the rows where season equals summer",
      years: "Group the rows by year, with the mean of tn",
      lines: "Draw a line of tn along year, with the fitted line from Trend",
    });
  });

  it("say what is set against what, in the heat and the NO2: two tables side by side, the season taken out, a correlation measured and the dots drawn", () => {
    expect(stepsOf("Does the heat bring the NO2?")).toMatchObject({
      air: "Take the NO2 of every day at Badalona, month by month",
      both: "Set the rows of Weather by month beside those of NO2 by month that agree with them on year month season",
      season: "Take from each value the mean of its month",
      measured: "Measure how nearly tx and no2 go up and down together, by the values (Pearson)",
      scatter: "Draw a dot for each row, no2 against tx, with the fitted line",
    });
  });

  // The commit is the history's, and moves when the history is written again: the words around it are the sentence's.
  it("say a yes or no as a reader would, by what it adds where it is yes and by nothing where it is no: the site's source without its tests, the dots of the files with their fitted line", () => {
    expect(stepsOf("What changes, and what is needed")).toMatchObject({
      source: expect.stringMatching(/^Take this site's source as a graph, at [^,]+, the last$/),
      scatter: "Draw a dot for each row, changes against needed, named by file, with the fitted line",
    });
  });

  it("say the hours of the evening's rise as a reader would, in the lockdown's April: the month kept by the board's own, five years between two, the rise worked out", () => {
    expect(stepsOf("What the lockdown did to the evening")).toMatchObject({
      month: "Keep the rows where month equals 4",
      some: "Keep the rows where year is between 2017 and 2021",
      late: "Keep the rows where hour is between 19 and 22",
      rise: "Add a column called rise, worked out as evening - afternoon, in µg/m³",
      bars: "Draw a bar for each year, as tall as rise",
    });
  });
});
