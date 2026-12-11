import type { Column } from "../Table";

/** The names of the keys that say when a row is, the finest first. */
const TIMES = ["hour", "day", "month", "season", "year"];

/**
 * Those of some keys that say when a row is, the finest first, as a date is
 * written — an hour of a day of a month, of a season, of a year — known by
 * their names however a reader wrote them: Year is the year. What a row is
 * named by, June 2026, and what its rows are counted as, months.
 */
export function timesOf(keys: readonly Column[]): Column[] {
  const at = (column: Column) => TIMES.indexOf(column.name.toLowerCase());
  return keys.filter((column) => at(column) >= 0).sort((a, b) => at(a) - at(b));
}
