import { describe, expect, it } from "vitest";
import { aKit } from "../../platform/blueprint/aKit";
import { parseBlueprint } from "../../platform/blueprint/parseBlueprint";
import { stepsOf } from "./stepsOf";

const steps = (lines: readonly string[]) => stepsOf(parseBlueprint(lines.join("\n"), aKit).blueprint, aKit);

describe("a blueprint read as a list of steps", () => {
  /**
   * The first example of the page, made up small: a station on the board,
   * the nights of its years, the whole years kept, the line fitted through
   * them, its change each decade on the board, and the bars of every year
   * with that line drawn over them.
   */
  const NIGHTS = [
    'station = dial "Place" value: X4',
    "n = nights place: station",
    'bars "Nights a year" table: n line: fit.line',
    'whole = keep "From 2001" table: n column: year is: at-least value: 2001',
    "fit = trend table: whole y: nights",
    'readout "Each decade" value: fit.per-ten',
  ];

  it("lists the steps in the order the data flows, the text's own wherever it is: the bars, written before the trend whose line they draw, after it", () => {
    expect(steps(NIGHTS).map((step) => step.node)).toEqual(["n", "whole", "fit", "bars"]);
  });

  it("says a number that only shows what a step works out with that step, rather than as a step of its own, where How is this worked out? takes a reader", () => {
    expect(steps(NIGHTS).find((step) => step.node === "fit")?.shown).toEqual(["readout"]);
    expect(steps(NIGHTS).flatMap((step) => step.shown)).toEqual(["readout"]);
  });

  it("leaves the dials to the board, where they are turned", () => {
    expect(steps(NIGHTS).map((step) => step.node)).not.toContain("station");
  });

  it("says every figure a step works out that the board shows with it, as the board has them, and a table shown as it is handed with the step that makes it", () => {
    const listed = steps(["n = nights", "s = summary table: n column: nights", 'readout "The mean" value: s.mean', 'readout "The most" value: s.highest', "t = top table: n by: nights count: 2", 'show-table "The two with the most" table: t']);
    expect(listed).toEqual([
      { node: "n", shown: [] },
      { node: "s", shown: ["readout", "readout-2"] },
      { node: "t", shown: ["show-table"] },
    ]);
  });

  it("keeps a number as a step of its own where it shows what is written on it, or nothing, and leaves to the board one that shows a dial's value as it is turned", () => {
    const listed = steps(['d = dial "Interest" value: 3', 'readout "Three" value: 3', 'readout "Nothing yet"', 'readout "The interest" value: d']);
    expect(listed).toEqual([
      { node: "readout", shown: [] },
      { node: "readout-2", shown: [] },
    ]);
  });

  it("keeps as a step of its own a number whose wire comes from no node there is, for its trouble to be seen", () => {
    const blueprint = { nodes: [{ id: "r", kind: "readout", x: 0, y: 0, values: {} }], wires: [{ from: { node: "gone", pin: "per-ten" }, to: { node: "r", pin: "value" } }] };
    expect(stepsOf(blueprint, aKit)).toEqual([{ node: "r", shown: [] }]);
  });

  it("reads a text written upside down in the order its data flows", () => {
    expect(steps(['readout "Each decade" value: fit.per-ten', "fit = trend table: n y: nights", "n = nights"])).toEqual([
      { node: "n", shown: [] },
      { node: "fit", shown: ["readout"] },
    ]);
  });

  it("keeps a note where it is written, a remark for whoever reads the steps next, and a node of a kind there is none of, whose trouble a reader has to see", () => {
    expect(steps(['note text: "Start here"', "n = nights", "x = nosuchkind table: n"]).map((step) => step.node)).toEqual(["note", "n", "x"]);
  });
});
