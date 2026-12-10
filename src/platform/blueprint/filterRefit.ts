import { ROW_TESTS } from "./ROW_TESTS";
import type { Column, Table } from "./Table";

/** The column a name means to a filter, or none, where the table has no such column. */
function picked(name: unknown, pick: (name: string | undefined) => Column): Column | undefined {
  try {
    return pick(name === undefined || name === "" ? undefined : String(name));
  } catch {
    return undefined;
  }
}

/**
 * A filter's test and value, written again when the column it asks about is
 * changed by hand, so that it keeps every row of the new one that holds
 * anything, rather than asking of it what it asked of the old one and
 * keeping none: at least the lowest, for a column of numbers, which says
 * where the column starts and which the reader then raises; that it has a
 * value, for a column of words, the value it asked for rubbed out. Nothing,
 * where it asked nothing yet, which keeps every row already; where its test
 * asks for no value, which asks the same of any column; or where the column
 * is the one it had, or one the table has not got, which the filter says.
 * The lowest is written as it is, not as a picture would round it, so that
 * the row that holds it is kept too; and what the filter asked before, and
 * does now, is said as the filter reads: whole equals yes; keeps every row:
 * year is at least 2007.
 *
 * @param before what the filter was handed when it last ran: its column, its test and its value
 * @param pick the column a name means to the filter, or, for none, the one it takes for itself
 */
export function filterRefit(
  table: Table,
  before: Readonly<Record<string, unknown>>,
  column: unknown,
  pick: (name: string | undefined) => Column,
): { readonly values: { readonly is: string; readonly value: string | undefined }; readonly was: string; readonly now: string } | undefined {
  const test = ROW_TESTS[String(before["is"])];
  const value = String(before["value"] ?? "").trim();
  if (!test || test.asks === "nothing" || value === "") return undefined;
  const was = picked(before["column"], pick);
  const now = picked(column, pick);
  if (!now || now.name === was?.name) return undefined;
  const asked = saidAs(was?.name ?? String(before["column"] ?? ""), String(before["is"]), test.asks === "two" ? value.split(/[\s,]+/).join(" and ") : value);
  // A row with nothing in the column passes no test that asks for something, so where there are such rows, the rows kept are said to be the others.
  const kept = table.rows.every((row) => ROW_TESTS["has-a-value"]?.test(row[now.name], "")) ? "keeps every row" : `keeps every row with a value of ${now.name}`;
  const lowest = now.kind === "number" ? lowestOf(table, now.name) : undefined;
  if (lowest === undefined) return { values: { is: "has-a-value", value: undefined }, was: asked, now: `${kept}: ${saidAs(now.name, "has-a-value")}` };
  return { values: { is: "at-least", value: String(lowest) }, was: asked, now: `${kept}: ${saidAs(now.name, "at-least", String(lowest))}` };
}

/** What a filter asks, in its tests' own words: whole equals yes, year is at least 2007, whole has a value. */
function saidAs(column: string, test: string, value = ""): string {
  return [column, ROW_TESTS[test]?.label ?? test, value].filter((word) => word !== "").join(" ");
}

/** The lowest number of a column, gone through once: a year of hours is more numbers than a call can be handed at once. */
function lowestOf(table: Table, column: string): number | undefined {
  let lowest: number | undefined;
  for (const row of table.rows) {
    const cell = row[column];
    if (typeof cell === "number" && (lowest === undefined || cell < lowest)) lowest = cell;
  }
  return lowest;
}
