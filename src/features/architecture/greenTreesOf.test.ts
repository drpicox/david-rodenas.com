import { describe, expect, it } from "vitest";
import { greenTreesOf } from "./greenTreesOf";

/** A tree as git names it, forty hexadecimal digits, told apart by a number. */
const tree = (n: number) => n.toString(16).padStart(40, "0");
/** The commits a tree is checked on, named as git does too. */
const HEAD = "c".repeat(40);
const OTHER = "d".repeat(40);
/** What is remembered once each of these trees was found green on HEAD, in this order. */
const foundGreen = (trees: readonly number[], text = "") => trees.reduce((kept, n) => greenTreesOf(kept).with(HEAD, tree(n)), text);
const from = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, at) => first + at);

describe("the trees found green, each on the commit it was checked on, as they are remembered", () => {
  it("holds a tree once it was found green on a commit, and no other tree", () => {
    const kept = greenTreesOf(foundGreen([1]));
    expect(kept.has(HEAD, tree(1))).toBe(true);
    expect(kept.has(HEAD, tree(2))).toBe(false);
  });

  it("does not hold a tree found green on another commit: the history's checks count what changed since the commit it is made on, so the same files can be red there", () => {
    expect(greenTreesOf(foundGreen([1])).has(OTHER, tree(1))).toBe(false);
  });

  it("holds nothing, when nothing was remembered yet", () => {
    expect(greenTreesOf("").has(HEAD, tree(1))).toBe(false);
    expect(greenTreesOf("").has("", "")).toBe(false);
  });

  it("keeps the last three hundred, forgetting the oldest first", () => {
    const kept = greenTreesOf(foundGreen(from(1, 301)));
    expect(kept.has(HEAD, tree(1))).toBe(false);
    expect([2, 150, 301].every((n) => kept.has(HEAD, tree(n)))).toBe(true);
  });

  it("keeps the last three hundred different ones, however often one of them was found green", () => {
    const kept = greenTreesOf(foundGreen([...from(1, 299), 150, 150, 300]));
    expect(kept.has(HEAD, tree(1))).toBe(true);
  });

  it("trusts nothing remembered before it kept the commit: a tree alone says nothing of the history it was checked against", () => {
    const kept = greenTreesOf(`${tree(7)}\n${tree(8)}\n`);
    expect(kept.has(HEAD, tree(7))).toBe(false);
    expect(kept.has("", tree(8))).toBe(false);
  });
});
