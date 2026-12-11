import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import type { Blueprint, PlacedNode } from "../../../platform/blueprint/Blueprint";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { valuesToChoose } from "./valuesToChoose";
import { withStepHandedTo } from "./withStepHandedTo";

/** The made-up nights, from 2000 to 2004, drawn as lines with the trend's line over them, and the trend's change each decade. */
const NIGHTS = parseBlueprint(['n = nights', 'lines "The nights, year by year" table: n line: fit.line', "fit = trend table: n y: nights", 'readout "Each decade" value: fit.per-ten'].join("\n"), aKit).blueprint;
const RAN = evaluateBlueprint(NIGHTS, aKit, { read: () => "" });
/** A step put in after the nights, as the chooser would put it, read by both. */
const after = (values: PlacedNode["values"], kind = "keep"): Blueprint => withStepHandedTo(NIGHTS, aKit, { node: "n", pin: "table" }, { id: "added", kind, x: 0, y: 0, values }, ["lines", "fit"]) as Blueprint;

describe("the values a step put in asks a reader to choose, before it is put in", () => {
  it("are the values of the column it keeps rows by, each with what the step would keep, and the step's sentence as far as the value: Keep some years… from the years there are", () => {
    expect(valuesToChoose(after({ column: "year", is: "at-least", value: "2000" }), aKit, RAN, "added")).toEqual({
      pin: "value",
      asks: "Keep the rows where year is at least",
      choices: [
        { value: "2000", label: "2000", gives: "all 5 years" },
        { value: "2001", label: "2001", gives: "keeps 4 of 5 years" },
        { value: "2002", label: "2002", gives: "keeps 3 of 5 years" },
        { value: "2003", label: "2003", gives: "keeps 2 of 5 years" },
        { value: "2004", label: "2004", gives: "keeps 1 of 5 years" },
      ],
    });
  });

  it("are none for a step whose value is not chosen from a list: one that sorts, one whose test asks for no value, or one not there", () => {
    expect(valuesToChoose(after({ by: "nights" }, "sort"), aKit, RAN, "added")).toBeNull();
    expect(valuesToChoose(after({ column: "year", is: "has-value" }), aKit, RAN, "added")).toBeNull();
    expect(valuesToChoose(NIGHTS, aKit, RAN, "added")).toBeNull();
  });
});
