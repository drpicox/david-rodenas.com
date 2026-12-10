import { describe, expect, it } from "vitest";
import { scaleOf } from "./scaleOf";

describe("an axis for some values", () => {
  it("runs between round numbers that hold every value, with round ticks", () => {
    const scale = scaleOf([3.2, 17.9]);
    expect([scale.low, scale.high]).toEqual([0, 20]);
    expect(scale.ticks).toEqual([0, 5, 10, 15, 20]);
  });

  it("need not start at zero, when the values are far from it", () => {
    const scale = scaleOf([1991, 2025]);
    expect([scale.low, scale.high]).toEqual([1990, 2030]);
    expect(scale.ticks).toEqual([1990, 2000, 2010, 2020, 2030]);
  });

  it("starts at zero when asked, as bars must, and spans values below zero too", () => {
    expect(scaleOf([40, 45], { zero: true }).low).toBe(0);
    const both = scaleOf([-0.62, 0.41]);
    expect([both.low, both.high]).toEqual([-0.75, 0.5]);
    expect(both.ticks).toContain(0);
  });

  it("says where a value falls along it, from 0 at the low end to 1 at the high", () => {
    const scale = scaleOf([0, 10]);
    expect(scale.at(5)).toBe(0.5);
  });

  it("gives one value, or none, a span to stand in", () => {
    expect(scaleOf([7]).ticks.length).toBeGreaterThan(1);
    expect([scaleOf([]).low, scaleOf([]).high]).toEqual([0, 1]);
  });

  /** The mean nights of a season ran to 23.97 °C, an axis to 24 drew the last of them at its very top, and the words of the line over them had nowhere to stand but across them. */
  it("keeps free above the highest value the share of it asked for, going on a round step at a time", () => {
    expect(scaleOf([20.9, 23.97]).high).toBe(24);
    const roomy = scaleOf([20.9, 23.97], { room: 1 / 15 });
    expect([roomy.high, roomy.ticks.at(-1)]).toEqual([25, 25]);
    expect(1 - roomy.at(23.97)).toBeGreaterThanOrEqual(1 / 15);
    expect(scaleOf([0, 14], { zero: true, room: 1 / 15 }).high, "as much as is asked, and no step more").toBe(15);
    expect(scaleOf([0, 33], { zero: true, room: 1 / 15 }).high, "where the round number above leaves room already").toBe(40);
  });
});
