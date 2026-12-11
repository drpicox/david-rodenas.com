import { describe, expect, it } from "vitest";
import { meansBy } from "./meansBy";
import type { Row } from "../Table";

const months: readonly Row[] = [
  { year: 2023, month: 1, tn: 6 },
  { year: 2023, month: 7, tn: 22 },
  { year: 2024, month: 1, tn: 8 },
  { year: 2024, month: 7, tn: null },
  { year: 2025, month: 1, tn: "—" },
  { year: 2025, month: 7, tn: 24 },
  { year: 2025, month: 8 },
];
const tn = (row: Row) => row["tn"];

describe("the mean of a column for each key", () => {
  it("is the mean of the numbers of the rows of each key, the keys in the order their first number came", () => {
    expect([...meansBy(months, (row) => row["month"], tn)]).toEqual([
      [1, 7],
      [7, 23],
    ]);
  });

  it("leaves out of a mean what holds nothing, or words, and is no mean at all of a key none of whose rows holds a number", () => {
    const yearly = meansBy(months, (row) => row["year"], tn);
    expect([yearly.get(2024), yearly.get(2025)]).toEqual([8, 24]);
    expect(meansBy(months, (row) => row["month"], tn).has(8)).toBe(false);
  });

  /** As every mean of a key was worked out before it was said once, so that no figure a page draws moves in its last digit: added up the other way round, these three are 0.19999999999999998. */
  it("adds the numbers of a key up in the order they came, before dividing them", () => {
    const tenths: readonly Row[] = [{ tn: 0.1 }, { tn: 0.2 }, { tn: 0.3 }];
    expect(meansBy(tenths, () => "all", tn).get("all")).toBe((0.1 + 0.2 + 0.3) / 3);
  });

  it("is none, of no rows", () => {
    expect(meansBy([], () => "all", () => 1).size).toBe(0);
  });
});
