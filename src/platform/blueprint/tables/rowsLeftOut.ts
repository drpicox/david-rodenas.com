import { cellLabel } from "../nodes/cellLabel";
import type { Column, Row, Table } from "../Table";
import { timesOf } from "./timesOf";

/** No more rows than this are named: more, and a line saying which would be a list. */
const MOST = 3;

/** The months by their names, as a row is named by its month. */
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** The times a row is one of a coarser time by, said so: hour 16 of June, day 3 of 2026. */
const OF = ["hour", "day"];

/** A key's name, however a reader wrote it: Year is the year. */
const nameOf = (column: Column) => column.name.toLowerCase();

/** What a key of a row holds, as a reader says it: words and a year as they are, a month by its name, any other number after the key's name, hour 16, from 0. */
function keySaid(row: Row, column: Column): string {
  const cell = row[column.name];
  if (typeof cell !== "number" || nameOf(column) === "year") return cellLabel(cell);
  return nameOf(column) === "month" ? (MONTHS[cell - 1] ?? cellLabel(cell)) : `${column.name} ${cellLabel(cell)}`;
}

/**
 * A row by its keys, as a reader names it: what it is about first, a
 * station, then when it is, the finest first, as a date is written, June
 * 2026, an hour or a day said as of what it is one of, hour 16 of June
 * 2026; a season unsaid where a month says it.
 */
function rowNamed(row: Row, keys: readonly Column[]): string {
  const times = timesOf(keys);
  const what = keys.filter((column) => !times.includes(column));
  const when = times.filter((column) => nameOf(column) !== "season" || !times.some((other) => nameOf(other) === "month"));
  const said = when.map((column, at) => `${keySaid(row, column)}${OF.includes(nameOf(column)) && at < when.length - 1 ? " of" : ""}`);
  return [...what.map((column) => keySaid(row, column)), ...said].join(" ");
}

/** How many rows a step left out, and, where so few that a line can say which, each by the name a reader knows it by. */
export interface LeftOut {
  readonly count: number;
  readonly named?: readonly string[];
}

/**
 * The rows of a table a step was handed that the table it gave left out —
 * the years a filter did not keep — counted, and, where three or fewer,
 * named by the table's keys as a reader names a row, 2026, June 2026, or
 * else by its first column, since naming only some of more would say the
 * rest were there. Only of a step that gave back some of the very rows it
 * was handed: one that made rows of its own, a mean a year, left none out,
 * it made them anew, and nothing is said of it. The board says these under
 * a picture, of each step before it, and a list of steps under the step
 * itself.
 */
export function rowsLeftOut(handed: Table, gave: Table): LeftOut | undefined {
  const was = new Set(handed.rows);
  if (!gave.rows.every((row) => was.has(row))) return undefined;
  const kept = new Set(gave.rows);
  const left = handed.rows.filter((row) => !kept.has(row));
  if (left.length === 0 || left.length > MOST) return { count: left.length };
  const keys = handed.columns.filter((column) => column.key);
  const naming = keys.length > 0 ? keys : handed.columns.slice(0, 1);
  return { count: left.length, named: left.map((row) => rowNamed(row, naming)) };
}
