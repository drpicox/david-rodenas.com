import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { knownAs } from "./knownAs";

/** One season made up small: the years, a row a year, drawn as lines with the trend's line over them, and the trend's change each decade shown twice. */
const SEASON = parseBlueprint(
  [
    "n = nights",
    "years = group table: n by: year how: mean value: nights",
    'lines "The mean night, year by year" table: years line: fit.line',
    "fit = trend table: years y: nights",
    'readout "Each decade" value: fit.per-ten',
    'again = readout "Again" value: fit.per-ten',
  ].join("\n"),
  aKit,
).blueprint;

describe("a step, by the name a reader knows it by", () => {
  it("is, where it has no title of its own, the figures of the board it works out, as the board titles them: a trend is known by its change each decade", () => {
    expect(knownAs(SEASON, aKit, "fit")).toBe("Each decade and Again");
  });

  it("is its own title wherever the page or a reader wrote one, before any figure it works out: a trend renamed is called what it was named", () => {
    const renamed = { ...SEASON, nodes: SEASON.nodes.map((node) => (node.id === "fit" ? { ...node, title: "Decade slope" } : node)) };
    expect(knownAs(renamed, aKit, "fit")).toBe("Decade slope");
  });

  it("is its own title where it has one, and its kind's where it has none: a picture by the title it is drawn under", () => {
    expect(knownAs(SEASON, aKit, "lines")).toBe("The mean night, year by year");
    expect(knownAs(SEASON, aKit, "years")).toBe("Group");
  });

  it("is what it is called in the blueprint where there is no such step", () => {
    expect(knownAs(SEASON, aKit, "gone")).toBe("gone");
  });
});
