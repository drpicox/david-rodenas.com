import type { Table } from "../Table";

/**
 * The lowest number of a column, or none, where it holds no number: where a
 * filter that keeps every row of it starts. Gone through once, as a year of
 * hours is more numbers than a call can be handed at once.
 */
export function lowestOf(table: Table, column: string): number | undefined {
  let lowest: number | undefined;
  for (const row of table.rows) {
    const cell = row[column];
    if (typeof cell === "number" && (lowest === undefined || cell < lowest)) lowest = cell;
  }
  return lowest;
}
