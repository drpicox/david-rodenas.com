import type { Column, Table } from "../Table";
import { cellLabel } from "./cellLabel";

/**
 * Whether an x comes more than once among the rows a picture of one series
 * draws — every station's years, side by side — and, where it does, what
 * tells those rows apart: the first key of the table that differs among
 * them, to choose one of; nothing, where no key does.
 */
export function comesAgain(table: Table, x: Column, rows: Table["rows"]): { readonly apart?: Column } | undefined {
  const seen = new Set<string>();
  const again = rows.some((row) => {
    const at = cellLabel(row[x.name]);
    return seen.has(at) || !seen.add(at);
  });
  if (!again) return undefined;
  const apart = table.columns.find((column) => column.key && column.name !== x.name && new Set(rows.map((row) => cellLabel(row[column.name]))).size > 1);
  return apart ? { apart } : {};
}
