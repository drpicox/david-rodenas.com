// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { examplesOf } from "../platform/blueprint/text/examplesOf";
import { blueprintKitOf } from "../platform/plugin/blueprintKitOf";
import { FilesInBrowser } from "../platform/workbench/browser/FilesInBrowser";
import { Workbench } from "../platform/workbench/browser/Workbench";
import { allFeatures } from "./allFeatures";

const ROOT = join(__dirname, "../..");
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const made: Workbench[] = [];

/** One of the blueprints the page of blueprints writes, at a workbench on a page, run on the files the site serves, as a reader opens it. */
function benchOf(title: string): HTMLElement {
  const page = readFileSync(join(ROOT, "content/projects/blueprints.md"), "utf8");
  const example = examplesOf(/^```::blueprint\n([\s\S]*?)^```/m.exec(page)?.[1] ?? "").find((each) => each.title === title);
  if (!example) throw new Error(`the page of blueprints writes none called ${title}`);
  const workbench = new Workbench({
    kit: blueprintKitOf(allFeatures),
    files: new FilesInBrowser(async (path) => readFileSync(join(ROOT, "public", path), "utf8")),
    examples: [example],
    own: { get: () => null, set: () => {} },
    opened: () => {},
    linkTo: () => "",
    copy: async () => {},
  });
  document.body.replaceChildren(workbench.element);
  workbench.wake();
  made.push(workbench);
  return workbench.element;
}

/** Waited on until it holds: a file on its way arrives when it does. */
async function until(holds: () => boolean): Promise<void> {
  for (let tries = 0; tries < 200 && !holds(); tries += 1) await settle();
  if (!holds()) throw new Error("it never came to hold");
}

/** A picture of the board, by its title. */
const card = (element: HTMLElement, title: string) => [...element.querySelectorAll<HTMLElement>(".wb-board .bp-card")].find((each) => each.querySelector("figcaption")?.textContent === title);
/** The years a line of the board runs through, as its points say them to whoever points at them. */
const yearsOf = (element: HTMLElement) => [...(card(element, "The season's mean night, year by year")?.querySelectorAll("circle title") ?? [])].map((title) => Number(/, (\d{4}):/.exec(title.textContent ?? "")?.[1]));
/** What the board says the season warmed by each decade. */
const decadeOf = (element: HTMLElement) => card(element, "Each decade")?.querySelector(".bp-readout .value")?.textContent ?? "";
/** A field of a node on the canvas, by the input it writes, set as a hand sets it. */
function set(element: HTMLElement, node: string, input: string, value: string): void {
  const row = [...element.querySelectorAll(`.wb-node[data-node="${node}"] .wb-row.wb-in`)].find((each) => each.querySelector(`.wb-pin[data-pin="${input}"]`));
  const field = row?.querySelector<HTMLInputElement | HTMLSelectElement>("select, input");
  if (!field) throw new Error(`no field for ${input} on ${node}`);
  field.value = value;
  field.dispatchEvent(new Event("change", { bubbles: true }));
}

afterEach(() => {
  for (const workbench of made.splice(0)) workbench.stop();
  document.body.replaceChildren();
});

/**
 * Anna's way through the fourth task of the study of the blueprints, as the
 * ＋ on a wire makes it: in One season, year by year, only the years from
 * 2015 on, put in on the wire into the trend, and the chart and the figure
 * after it moving together; then the filter taken out again, and both as
 * they were. Said of whatever years the site holds, so that a year that
 * ends, or the year still running, which some copies hold, changes no claim.
 */
describe("a filter put in on a wire of the page of blueprints, with the site's own data", () => {
  it("put in by the ＋ on the wire into Trend and set to the years from 2015, moves the chart and the figure together; taken out by Delete, gives both back, the wires joined again", async () => {
    const element = benchOf("One season, year by year");
    await until(() => decadeOf(element) !== "" && yearsOf(element).length > 0);
    const before = { years: yearsOf(element), decade: decadeOf(element) };
    expect(before.years[0]).toBeLessThan(2015);

    const wire = [...element.querySelectorAll<SVGElement>(".wb-wire-hit")].find((path) => path.dataset["to"] === "trend\u0000table")!;
    wire.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
    const plus = element.querySelector<HTMLButtonElement>(".wb-plus")!;
    expect([plus.title, plus.dataset["to"]], "named for what it puts in after, standing on the wire into Trend").toEqual(["Put a node in after A year a row", "trend\u0000table"]);
    plus.click();
    const search = element.querySelector<HTMLInputElement>(".wb-menu input")!;
    search.value = "filter";
    search.dispatchEvent(new Event("input"));
    search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(element.querySelector(".wb-status")?.textContent).toBe("Keep rows put after A year a row: The season's mean night, year by year and Trend now read it.");
    set(element, "keep", "is", "at-least");
    set(element, "keep", "value", "2015");
    await until(() => yearsOf(element)[0] === 2015 && decadeOf(element) !== before.decade);
    expect(yearsOf(element)).toEqual(before.years.filter((year) => year >= 2015));

    element.querySelector(".wb-canvas")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true, cancelable: true }));
    expect(element.querySelector(".wb-status")?.textContent).toBe("Keep rows taken out: The season's mean night, year by year and Trend now read A year a row. Undo brings it back.");
    await until(() => decadeOf(element) === before.decade);
    expect([yearsOf(element), element.querySelector('.wb-node[data-node="keep"]')]).toEqual([before.years, null]);
    const into = (node: string) => [...element.querySelectorAll<SVGElement>(".wb-wire-hit")].some((path) => path.dataset["to"] === `${node}\u0000table`);
    expect([into("lines"), into("trend")], "the chart and the trend wired from A year a row again").toEqual([true, true]);
  });
});
