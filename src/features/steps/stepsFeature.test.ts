import { describe, expect, it } from "vitest";
import { benchOf } from "../../platform/plugin/benchOf";
import { stepsFeature } from "./stepsFeature";

describe("the blueprints as a list of steps", () => {
  it("shows a reader nothing yet: it brings no flag to switch on, and no bench a blueprint could open at", () => {
    expect(stepsFeature.flags).toBeUndefined();
    expect(benchOf([stepsFeature], () => true)).toBeUndefined();
  });
});
