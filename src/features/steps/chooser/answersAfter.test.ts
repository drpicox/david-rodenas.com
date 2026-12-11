import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import type { Blueprint, PlacedNode } from "../../../platform/blueprint/Blueprint";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { kitOf } from "../../../platform/blueprint/kitOf";
import type { NodeKind } from "../../../platform/blueprint/NodeKind";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { answersAfter } from "./answersAfter";
import { withStepHandedTo } from "./withStepHandedTo";

/** The made-up nights, ten in 2000 and two more each year to 2004, their mean and the trend through them each on the board. */
const NIGHTS_TEXT = [
  "n = nights",
  'lines "The nights, year by year" table: n line: fit.line',
  "fit = trend table: n y: nights",
  'readout "Each decade" value: fit.per-ten',
  "sum = summary table: n column: nights",
  'readout "The mean" value: sum.mean',
];
const NIGHTS = parseBlueprint(NIGHTS_TEXT.join("\n"), aKit).blueprint;
const RAN = evaluateBlueprint(NIGHTS, aKit, { read: () => "" });
const keeping = (value: number): Blueprint => {
  const keep: PlacedNode = { id: "keep", kind: "keep", x: 0, y: 0, values: { column: "year", is: "at-least", value } };
  return withStepHandedTo(NIGHTS, aKit, { node: "n", pin: "table" }, keep, ["lines", "fit", "sum"]) as Blueprint;
};

describe("what the answers of the board would be with a change made, before it is made", () => {
  it("says each figure as the board would say it, and what it was where the change moves it: the mean of the nights kept from 2003", () => {
    expect(answersAfter(NIGHTS, keeping(2003), aKit, RAN)).toEqual([
      { title: "Each decade", said: "+20 a decade" },
      { title: "The mean", said: "17", was: "14" },
    ]);
  });

  it("says a figure that could no longer be worked out with nothing: one year kept, through which no line is fitted", () => {
    expect(answersAfter(NIGHTS, keeping(2004), aKit, RAN)).toContainEqual({ title: "Each decade" });
  });

  it("works out only what the change reaches, on what each step was last handed, and fetches nothing: a step that would read a file cannot answer", () => {
    const asked: string[] = [];
    const station: NodeKind = {
      name: "station",
      title: "Station",
      role: "source",
      shelf: "Test",
      summary: "a number read from a station's file, made up for a test",
      inputs: [{ name: "place", label: "place", type: "text", initial: "A" }],
      outputs: [{ name: "value", label: "value", type: "number" }],
      run: ({ place }, context) => ({ outputs: { value: Number(context.read(`data/${String(place)}.txt`)) } }),
    };
    const kit = kitOf([...aKit.kinds.values(), station], [...aKit.types.values()]);
    const read: Blueprint = parseBlueprint(['s = station place: A', 'readout "Read" value: s.value', ...NIGHTS_TEXT].join("\n"), kit).blueprint;
    const ran = evaluateBlueprint(read, kit, { read: (path) => (asked.push(path), "5") });
    const elsewhere: Blueprint = { ...read, nodes: read.nodes.map((node) => (node.id === "s" ? { ...node, values: { place: "B" } } : node)) };
    expect(answersAfter(read, elsewhere, kit, ran)).toEqual([{ title: "Read" }, { title: "Each decade", said: "+20 a decade" }, { title: "The mean", said: "14" }]);
    expect(asked).toEqual(["data/A.txt"]);
  });

  it("says each figure as it stands where the change moves none, and nothing of a picture that shows no figure: the lines", () => {
    expect(answersAfter(NIGHTS, NIGHTS, aKit, RAN)).toEqual([
      { title: "Each decade", said: "+20 a decade" },
      { title: "The mean", said: "14" },
    ]);
  });
});
