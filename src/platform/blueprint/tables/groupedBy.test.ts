import { describe, expect, it } from "vitest";
import { groupedBy } from "./groupedBy";
import type { Row } from "../Table";

const months: readonly Row[] = [
  { year: 2024, month: 7, tn: 22 },
  { year: 2023, month: 1, tn: 6 },
  { year: 2024, month: 1, tn: 8 },
  { year: 2023, month: 7, tn: null },
  { year: 2025, month: 1, tn: 7 },
];

describe("rows grouped by a key", () => {
  it("are a group a key, in the order the first row of each came, each holding its rows in the order they came", () => {
    expect([...groupedBy(months, (row) => row["year"])]).toEqual([
      [2024, [months[0], months[2]]],
      [2023, [months[1], months[3]]],
      [2025, [months[4]]],
    ]);
  });

  it("hold every row once, in the group of its own key, as the very row it was", () => {
    const groups = groupedBy(months, (row) => row["month"]);
    const held = [...groups.values()].flat();
    expect([held.length, months.every((row) => held.filter((each) => each === row).length === 1)]).toEqual([months.length, true]);
    for (const [month, rows] of groups) expect(rows.map((row) => row["month"])).toEqual(rows.map(() => month));
  });

  it("are none, of no rows", () => {
    expect(groupedBy([], () => "any").size).toBe(0);
  });

  /** Copying a group again for every row it gains, as four steps once did, takes far longer than a test is given over this many, and a frame's time over the hours of every year of a measuring point grouped by season, which a dial before the step runs again whenever it is turned. */
  it("are grouped as they come, two hundred thousand of them in two at once", () => {
    const halves = groupedBy(
      Array.from({ length: 200_000 }, (_, at) => at),
      (at) => at % 2,
    );
    expect([halves.get(0)?.length, halves.get(1)?.length, halves.get(1)?.at(-1)]).toEqual([100_000, 100_000, 199_999]);
  });
});
