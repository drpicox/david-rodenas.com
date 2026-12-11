import { describe, expect, it } from "vitest";
import { benchOf } from "../../platform/plugin/benchOf";
import { allFeatures } from "../allFeatures";
import { lcarsFeature } from "../lcars/lcarsFeature";
import { stepsFeature } from "./stepsFeature";

describe("the blueprints as a list of steps", () => {
  it("shows a reader nothing yet: it brings no flag to switch on, and no bench a blueprint could open at", () => {
    expect(stepsFeature.flags).toBeUndefined();
    expect(benchOf([stepsFeature], () => true)).toBeUndefined();
  });

  /** The first bench whose flag is on is the one a blueprint opens at: a reader who switched both on chose the display first. */
  it("stands after the LCARS display among the features, so that a reader who chose the display keeps it", () => {
    expect(allFeatures.indexOf(stepsFeature)).toBe(allFeatures.indexOf(lcarsFeature) + 1);
  });
});
