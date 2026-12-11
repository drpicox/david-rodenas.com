import { describe, expect, it } from "vitest";
import { coreTypes } from "../coreTypes";
import type { InputPin, NodeKind } from "../NodeKind";
import { sentenceTemplateOf } from "./sentenceTemplateOf";

const TYPES = new Map(coreTypes.map((type) => [type.name, type]));

/** A kind of step with the inputs given, and the sentence given, where it has one. */
const kindOf = (inputs: readonly InputPin[], sentence?: string): NodeKind => ({
  name: "sort",
  title: "Sort",
  role: "step",
  shelf: "Tables",
  summary: "The rows in the order of a column.",
  ...(sentence !== undefined && { sentence }),
  inputs,
  outputs: [{ name: "table", label: "table", type: "table" }],
  run: () => ({}),
});

const TABLE: InputPin = { name: "table", label: "table", type: "table" };
const BY: InputPin = { name: "by", label: "by", type: "text", optional: true, editor: { kind: "column", of: "table" } };
const ORDER: InputPin = { name: "order", label: "order", type: "text", initial: "rising" };

describe("the sentence a kind of step is said by", () => {
  it("is the one its owner wrote for it, where there is one", () => {
    expect(sentenceTemplateOf(kindOf([TABLE, BY, ORDER], "Sort the rows by {by}, {order}"), TYPES)).toBe("Sort the rows by {by}, {order}");
  });

  it("is, where it has none, its title and what a reader sets on it, each by its label with a blank: what it has to be given first, and what it can do without in brackets", () => {
    expect(sentenceTemplateOf(kindOf([TABLE, BY, ORDER]), TYPES)).toBe("Sort: order {order}[, by {by}]");
    expect(sentenceTemplateOf(kindOf([TABLE, ORDER, { ...ORDER, name: "then", label: "then" }]), TYPES)).toBe("Sort: order {order}, then {then}");
  });

  it("leaves unsaid the table the step before hands it, which no hand writes, as a sentence of a step leaves its rows; a number, which a hand may write, is named", () => {
    expect(sentenceTemplateOf(kindOf([TABLE, BY]), TYPES)).toBe("Sort[: by {by}]");
    expect(sentenceTemplateOf(kindOf([{ name: "value", label: "value", type: "number" }]), TYPES)).toBe("Sort: value {value}");
  });

  it("names both tables where it has to be handed two, since either may come from a step further up than the one before", () => {
    expect(sentenceTemplateOf(kindOf([TABLE, { ...TABLE, name: "right", label: "the other" }]), TYPES)).toBe("Sort: table {table}, the other {right}");
  });

  it("begins with the first of what it can do without, where it has to be given nothing", () => {
    expect(sentenceTemplateOf(kindOf([TABLE, BY, { ...BY, name: "then", label: "then by" }]), TYPES)).toBe("Sort[: by {by}][, then by {then}]");
  });

  it("is its title alone where a reader sets nothing on it", () => {
    expect(sentenceTemplateOf(kindOf([TABLE]), TYPES)).toBe("Sort");
    expect(sentenceTemplateOf(kindOf([]), TYPES)).toBe("Sort");
  });

  it("names a yes or no in brackets by its blank alone, which holds its label where it is yes and nothing where it is no", () => {
    expect(sentenceTemplateOf(kindOf([TABLE, ORDER, { name: "fit", label: "with the fitted line", type: "flag", initial: true }]), TYPES)).toBe("Sort: order {order}[, {fit}]");
  });

  it("names an input with no label by its blank alone: a note is its words", () => {
    expect(sentenceTemplateOf({ ...kindOf([{ name: "text", label: "", type: "text", initial: "" }]), title: "Note" }, TYPES)).toBe("Note: {text}");
  });
});
