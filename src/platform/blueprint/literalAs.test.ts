import { describe, expect, it } from "vitest";
import { literalAs } from "./literalAs";

describe("a value written by hand, as the input it is written on takes it", () => {
  it("is a number where the input takes one: a typed 12 is twelve", () => {
    expect(literalAs("number", "12")).toBe(12);
    expect(literalAs("number", 12)).toBe(12);
  });

  /** As the text reads it (`flagOf`), which says what is wrong with a value that is neither: a node must be handed yes or no. */
  it("is yes or no where the input takes a flag: yes, true, on and 1 are yes, written or handed over as they are, anything else no", () => {
    expect(["yes", "true", "on", "1", 1, true].map((literal) => literalAs("flag", literal))).toEqual([true, true, true, true, true, true]);
    expect(["no", "false", "off", "0", 0, false, "", "maybe", 2].map((literal) => literalAs("flag", literal))).toEqual([false, false, false, false, false, false, false, false, false]);
  });

  it("is words where the input takes words: a year chosen from a list is the year written", () => {
    expect(literalAs("text", 2015)).toBe("2015");
  });

  it("is as written where the input takes a value of any kind", () => {
    expect(literalAs("value", 2015)).toBe(2015);
    expect(literalAs("value", "WU")).toBe("WU");
  });
});
