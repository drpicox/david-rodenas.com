import { describe, expect, it } from "vitest";
import { coreTypes } from "../coreTypes";
import { handedInputOf } from "./handedInputOf";
import type { InputPin, NodeKind } from "../NodeKind";

const TYPES = new Map(coreTypes.map((type) => [type.name, type]));

/** A kind of step that takes the inputs given. */
const kindOf = (inputs: readonly InputPin[]): NodeKind => ({ name: "step", title: "Step", role: "step", shelf: "Tables", summary: "A step.", inputs, outputs: [], run: () => ({}) });

const TABLE: InputPin = { name: "table", label: "table", type: "table" };
const COLUMN: InputPin = { name: "column", label: "column", type: "text", optional: true };

describe("the input a step is handed by the step before it, which a sentence of the steps leaves unsaid", () => {
  it("is its first, where no hand writes it and it is the one such input it has to be given: the rows a filter keeps some of", () => {
    expect(handedInputOf(kindOf([TABLE, COLUMN, { name: "is", label: "is", type: "text", initial: "equals" }]), TYPES)?.name).toBe("table");
  });

  it("is its first still where it can be handed besides something it does without: the line a trend fitted, over bars", () => {
    expect(handedInputOf(kindOf([TABLE, COLUMN, { name: "line", label: "fitted line", type: "line", optional: true }]), TYPES)?.name).toBe("table");
  });

  it("is none where it has to be handed two tables, as a join is: either may come from a step further up, so its sentence names both", () => {
    expect(handedInputOf(kindOf([TABLE, { ...TABLE, name: "right", label: "right" }, COLUMN]), TYPES)).toBeUndefined();
  });

  it("is none where a hand may write its first: a number shown is said, wired or written", () => {
    expect(handedInputOf(kindOf([{ name: "value", label: "value", type: "number" }]), TYPES)).toBeUndefined();
    expect(handedInputOf(kindOf([{ name: "value", label: "value", type: "number" }, TABLE]), TYPES)).toBeUndefined();
  });

  it("is none where it is handed nothing, as data coming in is not", () => {
    expect(handedInputOf(kindOf([]), TYPES)).toBeUndefined();
    expect(handedInputOf(kindOf([{ name: "station", label: "station", type: "text", initial: "WU" }]), TYPES)).toBeUndefined();
  });

  it("is anything no hand writes, a type of a feature's own among them: the graph of the site's source", () => {
    expect(handedInputOf(kindOf([{ name: "graph", label: "graph", type: "graph" }, COLUMN]), TYPES)?.name).toBe("graph");
  });
});
