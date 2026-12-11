import { describe, expect, it } from "vitest";
import { aKit } from "../../platform/blueprint/aKit";
import { parseBlueprint } from "../../platform/blueprint/text/parseBlueprint";
import { chainOf } from "./chainOf";

const chain = (lines: readonly string[], answer: string) => chainOf(parseBlueprint(lines.join("\n"), aKit).blueprint, aKit, answer);
/** A link said by its step, or by the steps folded in it. */
const said = (links: ReturnType<typeof chain>) => links.map((link) => ("folded" in link ? link.folded.map((step) => step.node) : link.node));

const NIGHTS = [
  'station = dial "Place" value: X4',
  "n = nights place: station",
  'bars "Nights a year" table: n line: fit.line',
  'whole = keep "From 2001" table: n column: year is: at-least value: 2001',
  "fit = trend table: whole y: nights",
  'readout "Each decade" value: fit.per-ten',
];

/** A trend at the end of as many filters as asked, each keeping the years from one on. */
const long = (filters: number) => [
  "n = nights",
  ...Array.from({ length: filters }, (_, at) => `k${at + 1} = keep table: ${at === 0 ? "n" : `k${at}`} column: year is: at-least value: ${2000 + at}`),
  `fit = trend table: k${filters} y: nights`,
  'readout "Each decade" value: fit.per-ten',
];

describe("the steps one answer is made of", () => {
  it("are the steps it stands on, in the order the data flows: the change each decade stands on the nights, the years kept and the trend it is shown with, and not on the bars beside them", () => {
    const links = chain(NIGHTS, "readout");
    expect(said(links)).toEqual(["n", "whole", "fit"]);
    expect(links.at(-1)).toEqual({ node: "fit", shown: [{ node: "readout", from: "per-ten" }] });
  });

  it("are, for a chart, the steps it draws from, and itself last: the bars, the nights and the line fitted through the years kept", () => {
    expect(said(chain(NIGHTS, "bars"))).toEqual(["n", "whole", "fit", "bars"]);
  });

  it("are seven at most to see: of more, the middle is folded, the three it starts from and the three that end in the answer standing", () => {
    expect(said(chain(long(7), "readout"))).toEqual(["n", "k1", "k2", ["k3", "k4", "k5"], "k6", "k7", "fit"]);
    expect(said(chain(long(6), "readout"))).toEqual(["n", "k1", "k2", ["k3", "k4"], "k5", "k6", "fit"]);
  });

  it("are all shown where they are seven or fewer", () => {
    expect(said(chain(long(5), "readout"))).toEqual(["n", "k1", "k2", "k3", "k4", "k5", "fit"]);
  });

  it("take in, where asked, the steps given besides, each in its place in the flow: a summary of the nights put in after them, under Each decade, though it stands on none of its steps", () => {
    const lines = [...NIGHTS, "mean = summary table: n"];
    expect(said(chainOf(parseBlueprint(lines.join("\n"), aKit).blueprint, aKit, "readout", new Set(["mean"])))).toEqual(["n", "whole", "fit", "mean"]);
    expect(said(chain(lines, "readout")), "none besides, where none are given").toEqual(["n", "whole", "fit"]);
  });

  it("fold the steps given besides with the rest, where there are more than seven", () => {
    const lines = [...long(6), "mean = summary table: n"];
    expect(said(chainOf(parseBlueprint(lines.join("\n"), aKit).blueprint, aKit, "readout", new Set(["mean"])))).toEqual(["n", "k1", "k2", ["k3", "k4", "k5"], "k6", "fit", "mean"]);
  });

  it("are none for a node that is not there", () => {
    expect(chain(NIGHTS, "gone")).toEqual([]);
  });
});
