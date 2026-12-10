import { describe, expect, it } from "vitest";
import { readoutMarkup } from "./readoutMarkup";

describe("one number, large", () => {
  it("is said as it would be read, with its unit and a line on what it is", () => {
    expect(readoutMarkup({ figure: "−0.421", unit: "r", about: "monthly heat against NO2" }).html).toBe('<div class="bp-readout"><span class="value">−0.421</span><span class="unit"> r</span><p class="about">monthly heat against NO2</p></div>');
  });

  it("says which way it goes, where it is a change, before what it is", () => {
    expect(readoutMarkup({ figure: "+5.65", unit: "days a decade", way: "more each decade", about: "along the straight line" }).html).toBe('<div class="bp-readout"><span class="value">+5.65</span><span class="unit"> days a decade</span><p class="way">more each decade</p><p class="about">along the straight line</p></div>');
  });

  it("needs none of them", () => {
    expect(readoutMarkup({ figure: "12" }).html).toBe('<div class="bp-readout"><span class="value">12</span></div>');
  });
});
