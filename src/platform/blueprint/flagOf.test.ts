import { describe, expect, it } from "vitest";
import { flagOf } from "./flagOf";

describe("yes or no, as a value says it", () => {
  it("is yes for yes, true and on, and no for no, false and off, as the text writes them", () => {
    expect(["yes", "true", "on"].map(flagOf)).toEqual([true, true, true]);
    expect(["no", "false", "off"].map(flagOf)).toEqual([false, false, false]);
  });

  it("is yes or no handed over as itself", () => {
    expect([flagOf(true), flagOf(false)]).toEqual([true, false]);
  });

  /**
   * Decided on 11 December 2026, in the going-over that is to make the
   * blueprints trivial for anyone: 1 means yes and 0 means no, to the text
   * of a blueprint as to a run. A run took a 1 a dial handed it for yes,
   * while the text refused a 1 written on the node, and read one written on
   * a dial wired into yes or no as no; 1 and 0 are how a reader who has
   * written a program, or an agent, may well write yes and no.
   */
  it("is yes for 1 and no for 0, written as words or handed over as numbers", () => {
    expect([flagOf("1"), flagOf(1), flagOf("0"), flagOf(0)]).toEqual([true, true, false, false]);
  });

  /** The text says what is wrong with such a value; a run, which must hand a node yes or no, takes it for no. */
  it("is neither for anything else: other words, other numbers, nothing", () => {
    expect(["maybe", "", "2", "yes please", 2, -1, null, undefined].map(flagOf)).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined]);
  });
});
