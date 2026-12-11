import { describe, expect, it } from "vitest";
import { benchOf } from "../../platform/plugin/benchOf";
import { allFeatures } from "../allFeatures";
import { stepsFeature } from "./stepsFeature";

describe("the blueprints as a list of steps", () => {
  it("are a flag a reader chooses, ?steps=on, which no reader is put in: no trial draws it yet", () => {
    const [flag] = stepsFeature.flags ?? [];
    expect(flag).toMatchObject({ name: "steps", description: expect.stringMatching(/^the blueprints as numbered steps: each a sentence whose words can be changed/) });
    expect(flag?.description, "the canvas a press away, called as the press that puts it there calls it: Work on it as nodes and wires").toMatch(/; the canvas of nodes and wires one press away$/);
    expect(flag?.trial).toBeUndefined();
    expect(stepsFeature.flags).toHaveLength(1);
  });

  it("open a blueprint at a bench of their own while the flag is on, and leave it to the canvas while it is off", () => {
    expect(benchOf([stepsFeature], () => false)).toBeUndefined();
    expect(benchOf([stepsFeature], (flag) => flag === "steps")?.flag).toBe("steps");
  });

  it("stand after the LCARS display, so that a reader who chose the display keeps it", () => {
    expect(benchOf(allFeatures, (flag) => flag === "steps" || flag === "lcars")?.flag).toBe("lcars");
  });
});
