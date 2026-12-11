import type { Column, Credit, Table } from "../Table";

/** Two things said of a column, or of a credit, the same: words, numbers, a list of words, or nothing either way. */
const same = (one: unknown, other: unknown) => one === other || JSON.stringify(one) === JSON.stringify(other);

/** Whether two columns are said the same: every name for what they are, and nothing more on one than on the other. */
const sameColumn = (one: Column, other: Column) => one === other || [...new Set([...Object.keys(one), ...Object.keys(other)])].every((what) => same(one[what as keyof Column], other[what as keyof Column]));

const sameCredit = (one: Credit, other: Credit) => one.said === other.said && one.refreshed === other.refreshed;

/**
 * Whether two tables are one to whatever reads them: the same columns, said
 * the same way and in the same order, the same rows in the same order, cell
 * for cell, and credited to the same — whether or not they are the very same
 * rows. A step that gives back what it was given so, as a filter does that
 * keeps every row until a value is chosen on it, changes nothing a picture
 * after it draws, nor any figure worked out of it.
 */
export function sameTable(one: Table, other: Table): boolean {
  if (one === other) return true;
  const [credited, creditedToo] = [one.credits ?? [], other.credits ?? []];
  if (one.rows.length !== other.rows.length || one.columns.length !== other.columns.length || credited.length !== creditedToo.length) return false;
  if (!one.columns.every((column, at) => sameColumn(column, other.columns[at]!)) || !credited.every((credit, at) => sameCredit(credit, creditedToo[at]!))) return false;
  const names = one.columns.map((column) => column.name);
  return one.rows.every((row, at) => {
    const twin = other.rows[at]!;
    return row === twin || names.every((name) => Object.is(row[name], twin[name]));
  });
}
