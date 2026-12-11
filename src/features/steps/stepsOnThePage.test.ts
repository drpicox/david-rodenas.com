import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { Blueprint } from "../../platform/blueprint/Blueprint";
import type { Done, Evaluation } from "../../platform/blueprint/Evaluation";
import { evaluateBlueprint } from "../../platform/blueprint/run/evaluateBlueprint";
import { examplesOf } from "../../platform/blueprint/text/examplesOf";
import { numberSaid } from "../../platform/blueprint/numberSaid";
import { parseBlueprint } from "../../platform/blueprint/text/parseBlueprint";
import type { Table } from "../../platform/blueprint/Table";
import { blueprintKitOf } from "../../platform/plugin/blueprintKitOf";
import { allFeatures } from "../allFeatures";
import { chainOf } from "./chainOf";
import { choicePreview } from "./chooser/choicePreview";
import { chooserOf } from "./chooser/chooserOf";
import { flowOrderOf } from "./flowOrderOf";
import { resultOf } from "./said/resultOf";
import { type Step, stepsOf } from "./stepsOf";
import { trendPreview } from "./said/trendPreview";
import { usesOf } from "./usesOf";

const ROOT = new URL("../../..", import.meta.url).pathname;
const kit = blueprintKitOf(allFeatures);
/** The files the site serves, as the page reads them: a finished year more every January, and the year still running where it has been fetched. */
const read = (path: string) => readFileSync(join(ROOT, "public", path), "utf8");

interface Example {
  readonly title: string;
  readonly blueprint: Blueprint;
  readonly evaluation: Evaluation;
}

/** The page's twenty examples, each read and run with the site's own kinds and data, once. */
let examples: readonly Example[] = [];
// Running every blueprint of the page is the build's own work: half a second alone, up to three and a half when three checks run at once, as they do when agents commit together, and longer again under the coverage the deploy counts, on a machine slower than a desk, where the thirty seconds it gives each test are not given a hook.
beforeAll(() => {
  const page = readFileSync(join(ROOT, "content/projects/blueprints.md"), "utf8");
  examples = examplesOf(/^```::blueprint\n([\s\S]*?)^```/m.exec(page)?.[1] ?? "").map((example) => {
    const { blueprint } = parseBlueprint(example.text, kit);
    return { title: example.title, blueprint, evaluation: evaluateBlueprint(blueprint, kit, { read }) };
  });
}, 60_000);

function example(title: string): Example {
  const found = examples.find((each) => each.title === title);
  if (!found) throw new Error(`the page of blueprints writes none called ${title}`);
  return found;
}
const kindOf = ({ blueprint }: Example, id: string) => kit.kinds.get(blueprint.nodes.find((node) => node.id === id)?.kind ?? "");
const titled = ({ blueprint }: Example, title: string) => blueprint.nodes.find((node) => node.title === title)?.id ?? "";
/** The years a table's rows are, first to last as they stand. */
const yearsOf = (table: Table) => table.rows.map((row) => Number(row["year"]));
/** A node's title, as its card on the board is titled. */
const titleOf = ({ blueprint }: Example, id: string) => {
  const node = blueprint.nodes.find((each) => each.id === id);
  return node?.title ?? kit.kinds.get(node?.kind ?? "")?.title ?? id;
};
/** What a list of steps knows of a step besides what it gave: its title, and each picture that shows a figure of it, as that picture says it. */
const factsOf = (example: Example, step: Step) => ({
  title: titleOf(example, step.node),
  shown: step.shown.map((shown) => {
    const said = example.evaluation.get(shown.node);
    return { title: titleOf(example, shown.node), from: shown.from, ...(said?.state === "done" && { said: said.said }) };
  }),
});
const done = ({ evaluation }: Example, id: string): Done => {
  const result = evaluation.get(id);
  if (result?.state !== "done") throw new Error(`${id} gave nothing`);
  return result;
};
/** The words the canvas has that the plain words do not, and a list of steps never says. */
const JARGON = /\b(node|pin|wire|canvas|dial|board|readout|output|input)s?\b/i;

describe("the page of blueprints read as lists of steps", () => {
  it("has twenty examples, every one run", () => {
    expect(examples).toHaveLength(20);
    for (const each of examples) expect([...each.evaluation.values()].some((result) => result.state === "done")).toBe(true);
  });

  it("lists every example's steps in the order its data flows, each after every step it takes something from", () => {
    for (const each of examples) {
      const steps = stepsOf(each.blueprint, kit);
      const at = new Map(steps.flatMap((step, index) => [step.node, ...step.shown.map((shown) => shown.node)].map((id) => [id, index] as const)));
      for (const wire of each.blueprint.wires) {
        const [from, to] = [at.get(wire.from.node), at.get(wire.to.node)];
        if (from !== undefined && to !== undefined) expect(from, `${each.title}: ${wire.from.node} before ${wire.to.node}`).toBeLessThanOrEqual(to);
      }
    }
  });

  it("reads three examples in another order than their text's, each of which writes a picture before the trend whose line it draws, and every other as it is written", () => {
    const reordered = examples.filter((each) => flowOrderOf(each.blueprint).join() !== each.blueprint.nodes.map((node) => node.id).join());
    expect(reordered.map((each) => each.title)).toEqual(["Nights that do not cool", "One season, year by year", "Barcelona since 1780"]);
    for (const each of reordered) {
      const written = each.blueprint.nodes.map((node) => node.id);
      const early = each.blueprint.wires.filter((wire) => kindOf(each, wire.from.node)?.name === "trend" && wire.from.pin === "line" && written.indexOf(wire.to.node) < written.indexOf(wire.from.node));
      expect(early.map((wire) => kindOf(each, wire.to.node)?.role), each.title).toEqual(["paint"]);
    }
  });

  it("lists the first example in the order its data flows, the bars after the trend whose line they draw, as the text does not", () => {
    const nights = example("Nights that do not cool");
    expect(nights.blueprint.nodes.map((node) => node.id)).toEqual(["station", "kind", "days", "bars", "whole", "trend", "readout"]);
    expect(stepsOf(nights.blueprint, kit)).toEqual([
      { node: "days", shown: [] },
      { node: "whole", shown: [] },
      { node: "trend", shown: [{ node: "readout", from: "per-ten" }] },
      { node: "bars", shown: [] },
    ]);
  });

  it("says every number that shows a figure with the step that works it out, and leaves every dial to the board, in every example", () => {
    let folded = 0;
    for (const each of examples) {
      const steps = stepsOf(each.blueprint, kit);
      const listed = steps.flatMap((step) => [step.node, ...step.shown.map((shown) => shown.node)]);
      for (const node of each.blueprint.nodes) {
        const kind = kit.kinds.get(node.kind);
        if (kind?.role === "dial") expect(listed, `${each.title}: ${node.id}`).not.toContain(node.id);
        else expect(listed.filter((id) => id === node.id), `${each.title}: ${node.id}`).toHaveLength(1);
        const from = each.blueprint.wires.find((wire) => wire.to.node === node.id && wire.to.pin === "value")?.from.node;
        if (node.kind === "readout" && from !== undefined && kindOf(each, from)?.role !== "dial") {
          expect(steps.find((step) => step.node === from)?.shown.map((shown) => shown.node), `${each.title}: ${node.title}`).toContain(node.id);
          folded += 1;
        }
      }
    }
    expect(folded).toBeGreaterThanOrEqual(20);
  });

  /** A card's title said after a figure is where a reader looks for that figure: under a sum, its median is not shown as the card that shows its highest, nor a program's first figure as the picture it paints. */
  it("says beside the title of every picture that shows something of a step what that picture shows, in every example", () => {
    let cards = 0;
    for (const each of examples)
      for (const step of stepsOf(each.blueprint, kit)) {
        const result = each.evaluation.get(step.node);
        const kind = kindOf(each, step.node);
        if (result?.state !== "done" || !kind) continue;
        const parts = resultOf(kind, result, factsOf(each, step))
          .split("; ")
          .map((part) => part.split(", shown as "));
        // Each card and what it shows: a picture its own painting, a number the figure it is handed, as a figure is said wherever it is.
        const shows = [
          ...(kind.role === "paint" ? [{ title: titleOf(each, step.node), figure: result.painting?.caption ?? result.said }] : []),
          ...step.shown.map((shown) => ({ title: titleOf(each, shown.node), figure: numberSaid(Number(done(each, shown.node).inputs["value"])) })),
        ];
        for (const card of shows) {
          const said = parts.find(([, titles]) => titles?.includes(card.title))?.[0];
          expect(said, `${each.title}: ${card.title}`).toBeDefined();
          expect(said?.split(/[^\d.−]+/), `${each.title}: ${card.title} shows ${card.figure}, said as ${said}`).toEqual(expect.arrayContaining(card.figure.split(/[^\d.−]+/).filter(Boolean)));
          cards += 1;
        }
      }
    expect(cards).toBeGreaterThanOrEqual(40);
  });

  it("chains the change each decade of the first example to the days counted, the whole years kept and the trend", () => {
    const nights = example("Nights that do not cool");
    expect(chainOf(nights.blueprint, kit, titled(nights, "Each decade"))).toEqual([
      { node: "days", shown: [] },
      { node: "whole", shown: [] },
      { node: "trend", shown: [{ node: "readout", from: "per-ten" }] },
    ]);
  });

  it("chains the winters' cold of the night in the patterns of heat and NO2 with its middle folded: the two sources and their join, three folded, and the three that end in it", () => {
    const patterns = example("Patterns of heat and NO2");
    const links = chainOf(patterns.blueprint, kit, titled(patterns, "Winters: the cold of the night"));
    expect(links.map((link) => ("folded" in link ? link.folded.map((step) => step.node) : link.node))).toEqual(["heat", "air", "both", ["whole", "seasonless", "odd"], "spanned", "winters", "cold"]);
  });

  it("never offers a step the steps below it, nor one it hands anything to, to take what it works on from, in any example", () => {
    let offered = 0;
    for (const each of examples) {
      const order = stepsOf(each.blueprint, kit).map((step) => step.node);
      for (const id of order)
        for (const use of usesOf(each.blueprint, kit, id))
          for (const from of use.from) {
            expect(order.indexOf(from.node), `${each.title}: ${id}.${use.input} from ${from.node}`).toBeLessThan(order.indexOf(id));
            expect(each.blueprint.wires.some((wire) => wire.from.node === id && wire.to.node === from.node), `${each.title}: ${id} feeds ${from.node}`).toBe(false);
            offered += 1;
          }
    }
    expect(offered).toBeGreaterThan(100);
  });

  /** Said from the rows themselves, which gain a summer every January: while 2026 runs, 19 years, 2007 to 2025. */
  it("says under A year a row, in One season, how many years it made, and from which to which", () => {
    const season = example("One season, year by year");
    const id = titled(season, "A year a row");
    const kind = kindOf(season, id);
    if (!kind) throw new Error("no kind");
    const years = yearsOf(done(season, id).outputs["table"] as Table);
    expect(resultOf(kind, done(season, id))).toBe(`${years.length} years, ${Math.min(...years)} to ${Math.max(...years)}`);
  });

  /** Counted from the rows themselves: while 2026 runs, 2015 keeps 11 of the 19 years. A list is drawn as it opens, so the time a preview takes is its own test's; here, every year is said. */
  it("says, before a year is chosen to keep the years from, what each would keep, 2015 among them; and nothing of a choice it would have to fetch a file for", () => {
    const season = example("One season, year by year");
    const table = done(season, titled(season, "A year a row")).outputs["table"] as Table;
    const keep = kit.kinds.get("keep");
    if (!keep) throw new Error("no keep");
    const years = yearsOf(table);
    const said = choicePreview(keep, { table, column: "year", is: "at-least" }, "value", years, Infinity);
    expect(said.get(2015)).toBe(`keeps ${years.filter((year) => year >= 2015).length} of ${years.length} years`);
    expect(said.size).toBe(years.length);
    const days = kit.kinds.get("weather-days");
    if (!days) throw new Error("no weather-days");
    expect(choicePreview(days, { station: "WU" }, "kind", ["torrid-nights", "tropical-nights"], Infinity).size).toBe(0);
  });

  it("draws under every trend of the page the line the trend fits, its slope the trend's own", () => {
    let trends = 0;
    for (const each of examples)
      for (const node of each.blueprint.nodes.filter((one) => one.kind === "trend")) {
        const fitted = done(each, node.id);
        const { picture, fit } = trendPreview(fitted.inputs["table"] as Table, String(fitted.settled["x"]), String(fitted.settled["y"]));
        expect(fit.slope, `${each.title}: ${node.id}`).toBe(fitted.outputs["slope"]);
        expect(picture.html).toContain('<line class="fit"');
        trends += 1;
      }
    expect(trends).toBeGreaterThanOrEqual(4);
  });

  it("offers nothing after the first example's days that a step after them already does: they are drawn as bars and kept whole", () => {
    const nights = example("Nights that do not cool");
    const { change, look } = chooserOf(nights.blueprint, kit, nights.evaluation, { node: "days", pin: "table" });
    expect(look.map((offer) => offer.label)).not.toContain("Bars of days, year by year");
    expect(change.map((offer) => offer.label)).not.toContain("Only what was measured whole");
    expect(look.map((offer) => offer.label)).toContain("Trend of days");
  });

  /** A figure is there to be shown, as a number; never to be handed to a program as a setting it runs with, a rocket's acceleration made of a trend's change each decade; and never shown twice. */
  it("offers after every figure of every example only a number to show it, where none shows it yet", () => {
    let figures = 0;
    for (const each of examples)
      for (const step of stepsOf(each.blueprint, kit))
        for (const pin of (kindOf(each, step.node)?.outputs ?? []).filter((output) => output.type === "number")) {
          const { change, look } = chooserOf(each.blueprint, kit, each.evaluation, { node: step.node, pin: pin.name });
          const shown = each.blueprint.wires.some((wire) => wire.from.node === step.node && wire.from.pin === pin.name && kindOf(each, wire.to.node)?.name === "readout" && wire.to.pin === "value");
          expect([...change, ...look].map((offer) => offer.kind), `${each.title}: after ${step.node}.${pin.name}`).toEqual(shown ? [] : ["readout"]);
          figures += 1;
        }
    expect(figures).toBeGreaterThanOrEqual(60);
  });

  /** The plain words call the parts of a blueprint box, setting and answer: what a list of steps says is said in neither words, so it is plain in both. */
  it("says what each step of every example gave, and what can come after it, without a word of the canvas's", () => {
    for (const each of examples)
      for (const step of stepsOf(each.blueprint, kit)) {
        const result = each.evaluation.get(step.node);
        const kind = kindOf(each, step.node);
        if (result?.state === "done" && kind) {
          const facts = factsOf(each, step);
          // What the step and its pictures say of themselves, and the names of its figures, are their own words, the rocket's years on board among them; and the titles the blueprint's. The list's are the rest.
          const theirs = [result.painting?.caption, result.said, ...kind.outputs.map((pin) => pin.label), ...facts.shown.map((shown) => shown.said)].filter((words): words is string => Boolean(words));
          const said = resultOf(kind, result, { title: "A picture", shown: facts.shown.map((shown) => ({ ...shown, title: "A picture" })) });
          expect(theirs.reduce((left, words) => left.split(words).join("…"), said), `${each.title}: ${step.node}`).not.toMatch(JARGON);
        }
        for (const pin of kind?.outputs ?? []) {
          const { change, look } = chooserOf(each.blueprint, kit, each.evaluation, { node: step.node, pin: pin.name });
          // A figure put among the answers is said by the bench in its own words, as the canvas says it.
          for (const offer of [...change, ...look].filter((one) => one.kind !== "readout")) expect(offer.label, `${each.title}: after ${step.node}`).not.toMatch(JARGON);
        }
      }
  });
});
