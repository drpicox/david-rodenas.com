import { describe, expect, it } from "vitest";
import { dayKindSaid } from "./dayKindSaid";
import { weatherPresets } from "./weatherPresets";

const preset = (id: string) => {
  const found = weatherPresets.find((each) => each.id === id);
  if (!found) throw new Error(`no kind of day ${id}`);
  return found;
};

describe("what a kind of day is, in words", () => {
  it("is what is measured each day, and where it has to stand", () => {
    expect(weatherPresets.map((each) => dayKindSaid(each))).toEqual([
      "the daily minimum at least 25 °C",
      "the daily minimum at least 20 °C",
      "the daily maximum at least 30 °C",
      "the daily maximum at least 35 °C",
      "the daily minimum below 0 °C",
      "the daily rain at least 1 mm",
      "the daily rain at least 20 mm",
      "the most rain in one hour at least 10 mm/h",
    ]);
  });

  it("stands where the threshold is moved to, where it is", () => {
    expect(dayKindSaid(preset("torrid-nights"), 27.5)).toBe("the daily minimum at least 27.5 °C");
  });
});
