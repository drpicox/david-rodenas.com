import { keptRows } from "./keptRows";
import type { Refit } from "./NodeKind";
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
 * A filter's other inputs, written again when one of them is written by
 * hand, so that it never keeps no row by surprise.
 *
 * Given another column, it would ask of it what it asked of the old one, and
 * keep none: so it keeps every row of the new one that holds anything — at
 * least the lowest, for a column of numbers, which says where the column
 * starts and which the reader then raises; that it has a value, for a column
 * of words, the value it asked for rubbed out. Nothing, where it asked
 * nothing yet, which keeps every row already; where its test asks for no
 * value, which asks the same of any column; or where the column is the one it
 * had, or one the table has not got, which the filter says. The lowest is
 * written as it is, not as a picture would round it, so that the row that
 * holds it is kept too.
 *
 * Given another test, under which the value written on it keeps no row —
 * below the lowest year there is, or one of two ends where one is asked for —
 * its value is rubbed out, and it keeps every row until another is chosen. A
 * value a wire brings is not the filter's to rub out: whatever sends it holds
 * it. And the value itself, written by hand, is the hand's, whatever it keeps.
 *
 * What the filter asked before, and does now, is said as the filter reads:
 * whole equals yes; year is at least 2007, keeping every row.
 *
 * @param table what the filter was handed when it last ran, as a table
 * @param pin the input written by hand
 * @param values every value written on the filter now, the one written by hand among them
 * @param before what the filter was handed when it last ran: its column, its test and its value
 * @param pick the column a name means to the filter, or, for none, the one it takes for itself
 */
export function filterRefit(table: Table, pin: string, values: Readonly<Record<string, unknown>>, before: Readonly<Record<string, unknown>>, pick: (name: string | undefined) => Column): Refit | undefined {
  if (pin === "column") return forColumn(table, values["column"], before, pick);
  if (pin === "is") return forTest(table, values, before, pick);
  return undefined;
}

function forColumn(table: Table, column: unknown, before: Readonly<Record<string, unknown>>, pick: (name: string | undefined) => Column): Refit | undefined {
  const test = ROW_TESTS[String(before["is"])];
  const value = String(before["value"] ?? "").trim();
  if (!test || test.asks === "nothing" || value === "") return undefined;
  const was = picked(before["column"], pick);
  const now = picked(column, pick);
  if (!now || now.name === was?.name) return undefined;
  const asked = saidAs(was?.name ?? String(before["column"] ?? ""), String(before["is"]), value);
  // A row with nothing in the column passes no test that asks for something, so where there are such rows, the rows kept are said to be the others.
  const kept = table.rows.every((row) => ROW_TESTS["has-a-value"]?.test(row[now.name], "")) ? "keeping every row" : `keeping every row with a value of ${now.name}`;
  const lowest = now.kind === "number" ? lowestOf(table, now.name) : undefined;
  if (lowest === undefined) return { values: { is: "has-a-value", value: undefined }, was: asked, now: `${saidAs(now.name, "has-a-value")}, ${kept}` };
  return { values: { is: "at-least", value: String(lowest) }, was: asked, now: `${saidAs(now.name, "at-least", String(lowest))}, ${kept}` };
}

function forTest(table: Table, values: Readonly<Record<string, unknown>>, before: Readonly<Record<string, unknown>>, pick: (name: string | undefined) => Column): Refit | undefined {
  const test = ROW_TESTS[String(values["is"])];
  const written = String(values["value"] ?? "").trim();
  if (!test || test.asks === "nothing" || written === "" || table.rows.length === 0) return undefined;
  const column = picked(values["column"], pick);
  if (!column || keptRows(table.rows, column.name, values["is"], written).rows.length > 0) return undefined;
  return {
    values: { value: undefined },
    was: saidAs(column.name, String(before["is"]), String(before["value"] ?? "").trim()),
    now: `keeping every row until a value is chosen, as no row's ${column.name} ${test.label} ${written}`,
  };
}

/** What a filter asks, in its tests' own words: whole equals yes, year is between 2008 and 2009, year is from 2008 on, whole has a value. */
function saidAs(column: string, test: string, value = ""): string {
  const ends = ROW_TESTS[test]?.asks === "two" ? value.split(/[\s,]+/).filter(Boolean) : [];
  if (ends.length === 1) return `${column} is from ${ends[0]} on`;
  return [column, ROW_TESTS[test]?.label ?? test, ends.length > 1 ? ends.slice(0, 2).join(" and ") : value].filter((word) => word !== "").join(" ");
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
