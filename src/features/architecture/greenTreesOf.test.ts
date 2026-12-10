import { describe, expect, it } from "vitest";
import { greenTreesOf } from "./greenTreesOf";

/** A tree as git names it, forty hexadecimal digits, told apart by a number. */
const tree = (n: number) => n.toString(16).padStart(40, "0");
/** What is remembered once each of these trees was found green, in this order. */
const foundGreen = (trees: readonly number[], text = "") => trees.reduce((kept, n) => greenTreesOf(kept).with(tree(n)), text);
const from = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, at) => first + at);

describe("the trees found green, as they are remembered", () => {
  it("holds a tree once it was found green, and no other", () => {
    const kept = greenTreesOf(foundGreen([1]));
    expect(kept.has(tree(1))).toBe(true);
    expect(kept.has(tree(2))).toBe(false);
  });

  it("holds nothing, when nothing was remembered yet", () => {
    expect(greenTreesOf("").has(tree(1))).toBe(false);
    expect(greenTreesOf("").has("")).toBe(false);
  });

  it("keeps the last three hundred, forgetting the oldest first", () => {
    const kept = greenTreesOf(foundGreen(from(1, 301)));
    expect(kept.has(tree(1))).toBe(false);
    expect([2, 150, 301].every((n) => kept.has(tree(n)))).toBe(true);
  });

  it("keeps the last three hundred different trees, however often one of them was found green", () => {
    const kept = greenTreesOf(foundGreen([...from(1, 299), 150, 150, 300]));
    expect(kept.has(tree(1))).toBe(true);
  });

  it("reads what the check remembered before it kept more than one: a single tree, with nothing after it", () => {
    expect(greenTreesOf(tree(7)).has(tree(7))).toBe(true);
  });
});
