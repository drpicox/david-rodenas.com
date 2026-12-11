import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { examplesOf } from "../platform/blueprint/text/examplesOf";
import { lineageOf } from "../platform/blueprint/answers/lineageOf";
import { parseBlueprint } from "../platform/blueprint/text/parseBlueprint";
import { workedOutBy } from "../platform/blueprint/answers/workedOutBy";
import { blueprintKitOf } from "../platform/plugin/blueprintKitOf";
import { allFeatures } from "./allFeatures";

const ROOT = new URL("../..", import.meta.url).pathname;
const kit = blueprintKitOf(allFeatures);

/** One of the blueprints the page of blueprints writes, read with the site's own kinds, and a picture of its board found by the title a reader sees over it. */
function onThePage(title: string) {
  const page = readFileSync(join(ROOT, "content/projects/blueprints.md"), "utf8");
  const example = examplesOf(/^```::blueprint\n([\s\S]*?)^```/m.exec(page)?.[1] ?? "").find((each) => each.title === title);
  if (!example) throw new Error(`the page of blueprints writes none called ${title}`);
  const { blueprint } = parseBlueprint(example.text, kit);
  const picture = (shown: string) => {
    const found = blueprint.nodes.find((node) => node.title === shown);
    if (!found) throw new Error(`${title} has no picture called ${shown}`);
    return found.id;
  };
  const kindOf = (id: string | null) => blueprint.nodes.find((node) => node.id === id)?.kind;
  return { blueprint, picture, kindOf };
}

/**
 * The third task of the study of the blueprints, asked of the page's own
 * examples: which node works out the change each decade. Every reader was
 * taken by the board to the number that only shows it, and had to follow its
 * wire back to the trend.
 */
describe("How is this worked out?, asked of the page of blueprints", () => {
  it("leads from the change each decade of Nights that do not cool to its trend, which stands on the whole years, the days and both dials, and not on the bars", () => {
    const { blueprint, picture, kindOf } = onThePage("Nights that do not cool");
    const by = workedOutBy(blueprint, kit, picture("Each decade"));
    expect(kindOf(by)).toBe("trend");
    expect([...lineageOf(blueprint, picture("Each decade"))].map(kindOf).sort()).toEqual(["dial", "dial", "keep", "readout", "trend", "weather-days"]);
  });

  it("leads from the cold of the night in winter, among the patterns of heat and NO2, to its correlation", () => {
    const { blueprint, picture, kindOf } = onThePage("Patterns of heat and NO2");
    const by = workedOutBy(blueprint, kit, picture("Winters: the cold of the night"));
    expect([by, kindOf(by)]).toEqual(["cold", "correlation"]);
  });

  it("leads from a chart to the chart itself, which draws it from its table", () => {
    const { blueprint, picture, kindOf } = onThePage("Nights that do not cool");
    expect(kindOf(workedOutBy(blueprint, kit, picture("Days a year")))).toBe("bars");
  });
});
