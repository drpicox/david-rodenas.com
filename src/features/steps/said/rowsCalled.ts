import { pluralOf } from "../../../platform/blueprint/tables/pluralOf";
import type { Column, Table } from "../../../platform/blueprint/Table";
import { timesOf } from "../../../platform/blueprint/tables/timesOf";

/** What one row of a table is called, and more than one. */
export interface Called {
  readonly one: string;
  readonly many: string;
}

const ROWS: Called = { one: "row", many: "rows" };

/** Whether a column holds more than one value: a key that holds one, a station's years, names no row. */
const varies = (table: Table, column: Column) => table.rows.some((row) => row[column.name] !== table.rows[0]?.[column.name]);

/**
 * What a table's rows are, as a reader counts them — 19 years, 240 months,
 * 11 stations — read off the keys that hold more than one value, or, where
 * none does, the keys there are: what the one such key names, or, where
 * every one is a time, the finest of them, an hour of a month, a month of a
 * year and its season. Rows, where things that are not times vary together,
 * the years of many stations, or a key has a name of a reader's own, which
 * no plural is made of. A key is known by its name however a reader wrote
 * it: Year is the year.
 */
export function rowsCalled(table: Table): Called {
  const keys = table.columns.filter((column) => column.key);
  const varying = keys.filter((column) => varies(table, column));
  const naming = varying.length > 0 ? varying : keys;
  const times = timesOf(naming);
  const one = (naming.length === 1 ? naming[0] : times.length === naming.length ? times[0] : undefined)?.name.toLowerCase();
  const many = one === undefined ? undefined : pluralOf(one);
  return one !== undefined && many !== undefined ? { one, many } : ROWS;
}
