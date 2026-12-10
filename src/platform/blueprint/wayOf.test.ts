import { describe, expect, it } from "vitest";
import { wayOf } from "./wayOf";

const decade = { per: "a decade", over: "each decade" };

describe("which way a change goes, in words", () => {
  it("is more where it rises, less where it falls, and the same where it does neither, as the figure is said", () => {
    expect([wayOf(5.65, decade), wayOf(-0.627, decade), wayOf(0, decade), wayOf(-0, decade)]).toEqual(["more each decade", "less each decade", "the same each decade", "the same each decade"]);
  });

  it("goes along whatever the change is over", () => {
    expect(wayOf(1.2, { per: "for each ten of tm", over: "as tm rises" })).toBe("more as tm rises");
  });
});
