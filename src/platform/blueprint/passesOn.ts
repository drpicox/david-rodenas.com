import type { Table } from "./Table";

/**
 * Whether what a step gives passes on what it was given, of the type the
 * two are: a table with every column of the one it was given, some of its
 * rows kept, put in another order, or with more columns beside them, so that
 * whatever read the one can read the other; not one made of it, a row a
 * year of a row a month, whose columns are not those a picture after it
 * asks for. Anything but a table, which has no columns to lose, is passed
 * on whole; nothing is not passed on.
 */
export function passesOn(type: string, given: unknown, gives: unknown): boolean {
  if (gives === undefined) return false;
  if (type !== "table") return true;
  const names = new Set((gives as Table).columns.map((column) => column.name));
  return (given as Table).columns.every((column) => names.has(column.name));
}
