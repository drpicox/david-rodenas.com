import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { examplesOf } from "../platform/blueprint/examplesOf";
import { lineSaid } from "../platform/blueprint/lineSaid";
import { numberSaid } from "../platform/blueprint/numberSaid";
import type { StraightLine } from "../platform/blueprint/StraightLine";
import { blueprintKitOf } from "../platform/plugin/blueprintKitOf";
import { OpenBlueprint } from "../platform/workbench/OpenBlueprint";
import { allFeatures } from "./allFeatures";

const ROOT = new URL("../..", import.meta.url).pathname;
const read = (path: string) => readFileSync(join(ROOT, "public", path), "utf8");
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

/** One of the blueprints the page of blueprints writes, open at a bench as a reader opens it, and run on the files the site serves. */
async function opened(title: string): Promise<OpenBlueprint> {
  const page = readFileSync(join(ROOT, "content/projects/blueprints.md"), "utf8");
  const example = examplesOf(/^```::blueprint\n([\s\S]*?)^```/m.exec(page)?.[1] ?? "").find((each) => each.title === title);
  if (!example) throw new Error(`the page of blueprints writes none called ${title}`);
  const open = new OpenBlueprint({ kit: blueprintKitOf(allFeatures), files: { read, listen: () => () => {} }, examples: [example], own: { get: () => null, set: () => {} }, linkTo: () => "", copy: async () => {} }, () => {});
  open.wake();
  await settle();
  return open;
}

/** A picture of the board, by the title a reader sees over it. */
const card = (open: OpenBlueprint, title: string) => {
  const found = open.cards().find((each) => each.title === title);
  if (!found) throw new Error(`the board has no picture called ${title}`);
  return found;
};
/** What a node gave, by the name of its output. */
const given = (open: OpenBlueprint, id: string, output: string) => {
  const result = open.evaluation.get(id);
  return result?.state === "done" ? result.outputs[output] : undefined;
};

/**
 * The first task of the study of the blueprints, asked of the page's first
 * example: what Nights that do not cool shows, read off its board without
 * opening anything. Every reader looked for the straight line its words
 * promise, and found only bars; what a torrid night is was said only at the
 * foot of a node, cut off; and whether 5.65 days a decade meant more or
 * fewer was left to be guessed.
 */
describe("the board of Nights that do not cool, read without opening anything", () => {
  it("draws over its bars the straight line its words promise, fitted through the whole years, with the change it makes each decade beside it", async () => {
    const open = await opened("Nights that do not cool");
    const line = given(open, "trend", "line") as StraightLine;
    const { painting } = card(open, "Days a year");
    expect(painting?.html.match(/<path class="fit"/g)).toHaveLength(1);
    expect(painting?.html).toContain(`>${lineSaid(line, "days")}</text>`);
    expect(lineSaid(line, "days")).toMatch(/^[+−]\d+(\.\d+)? days a decade$/);
    const years = (given(open, "whole", "table") as { rows: { year: number }[] }).rows.map((row) => row.year);
    expect([line.from, line.to], "from the first whole year to the last, and no further").toEqual([Math.min(...years), Math.max(...years)]);
    expect(painting?.caption).toContain(`, and the straight line fitted from ${line.from} to ${line.to}, ${lineSaid(line, "days")}`);
  });

  it("says under the dial of the kind of day what the kind chosen is: what a torrid night is, and what a frost day is once it is turned to one", async () => {
    const open = await opened("Nights that do not cool");
    const kind = () => open.dials().find((dial) => dial.label === "Kind of day");
    expect(kind()).toMatchObject({ said: "torrid nights", about: "the daily minimum at least 25 °C" });
    open.write(kind()?.node ?? "", "value", "frost-days", true);
    await settle();
    expect(kind()).toMatchObject({ said: "frost days", about: "the daily minimum below 0 °C" });
  });

  it("says under the dial of the kind of day what its node counts once its threshold is moved, not what the kind counts by itself", async () => {
    const open = await opened("Nights that do not cool");
    open.write("days", "threshold", 22, true);
    await settle();
    expect(open.dials().find((dial) => dial.label === "Kind of day")).toMatchObject({ said: "torrid nights", about: "the daily minimum at least 22 °C" });
    const days = (given(open, "days", "table") as { columns: { name: string; about?: string }[] }).columns.find((column) => column.name === "days");
    expect(days?.about, "as the days it counted say").toBe("torrid nights: the daily minimum at least 22 °C");
  });

  it("offers on the dial of the station no choice that would stand every station's years on one another in one row of bars", async () => {
    const open = await opened("Nights that do not cool");
    const station = open.dials().find((dial) => dial.label === "Station");
    const offered = station?.editor.kind === "choice" ? station.editor.choices.map((choice) => choice.label) : [];
    expect(offered).toContain("Badalona - Museu");
    expect(offered.filter((label) => /^every /.test(label))).toEqual([]);
  });

  it("says under its change each decade which years the straight line was fitted without, and why: the ones not measured whole", async () => {
    const open = await opened("Nights that do not cool");
    const all = (given(open, "days", "table") as { rows: { year: number; whole: string }[] }).rows;
    const kept = new Set((given(open, "whole", "table") as { rows: { year: number }[] }).rows.map((row) => row.year));
    const without = all.filter((row) => !kept.has(row.year)).map((row) => String(row.year));
    expect(without.length, "a few years, which a line can name").toBeGreaterThan(0);
    expect(without.length).toBeLessThanOrEqual(3);
    const named = without.length > 1 ? `${without.slice(0, -1).join(", ")} and ${without.at(-1)}` : without[0];
    expect(card(open, "Each decade").leftOut).toBe(`${named} left out by Only the whole years`);
    expect(card(open, "Days a year").leftOut, "the bars draw every year").toBeUndefined();
  });

  it("says its change each decade with its sign, and in words which way it goes: more such nights each decade, or fewer", async () => {
    const open = await opened("Nights that do not cool");
    const perTen = given(open, "trend", "per-ten") as number;
    const html = card(open, "Each decade").painting?.html ?? "";
    const figure = numberSaid(perTen, { signed: true });
    expect(figure, "a sign before it, whichever way it goes").toMatch(/^[+−]/);
    expect(html).toContain(`<span class="value">${figure}</span><span class="unit"> days a decade</span><p class="way">${perTen > 0 ? "more" : "less"} each decade</p>`);
    const result = open.evaluation.get(card(open, "Each decade").node);
    expect(result?.state === "done" && result.said).toBe(`${figure} days a decade, ${perTen > 0 ? "more" : "less"} each decade`);
  });
});
