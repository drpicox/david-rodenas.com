import { cellLabel } from "./nodes/cellLabel";
import type { Table } from "./Table";

/** No more rows than this are named: more, and a line saying which would be a list. */
const MOST = 3;

/** How many rows a step left out, and, where so few that a line can say which, each by the name a reader knows it by. */
export interface LeftOut {
  readonly count: number;
  readonly named?: readonly string[];
}

/**
 * The rows of a table a step was handed that the table it gave left out —
 * the years a filter did not keep — counted, and, where three or fewer,
 * named by the table's keys, a year, or else by its first column, since
 * naming only some of more would say the rest were there. Only of a step
 * that gave back some of the very rows it was handed: one that made rows
 * of its own, a mean a year, left none out, it made them anew, and nothing
 * is said of it. The board says these under a picture, of each step before
 * it, and a list of steps under the step itself.
 */
export function rowsLeftOut(handed: Table, gave: Table): LeftOut | undefined {
  const was = new Set(handed.rows);
  if (!gave.rows.every((row) => was.has(row))) return undefined;
  const kept = new Set(gave.rows);
  const left = handed.rows.filter((row) => !kept.has(row));
  if (left.length === 0 || left.length > MOST) return { count: left.length };
  const keys = handed.columns.filter((column) => column.key);
  const naming = keys.length > 0 ? keys : handed.columns.slice(0, 1);
  return { count: left.length, named: left.map((row) => naming.map((column) => cellLabel(row[column.name])).join(" ")) };
}
