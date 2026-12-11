import { ROW_TESTS } from "./ROW_TESTS";
import { rowTestOf } from "./rowTestOf";
import type { Row } from "../Table";

/**
 * The rows a filter keeps: those whose column passes its test — or, while
 * the test asks for a value and none is written, every one, and it is said
 * to have asked nothing yet. A filter added a moment ago, or one whose test
 * was just changed, would otherwise keep no row at all, and everything after
 * it would look as if the data had gone. A test there is none of is refused
 * in words that name the ones there are.
 */
export function keptRows(rows: readonly Row[], column: string, is: unknown, value: unknown): { readonly rows: readonly Row[]; readonly asked: boolean } {
  const test = rowTestOf(is);
  if (!test) throw new Error(`is: there is no test ${String(is)}: there are ${Object.keys(ROW_TESTS).join(", ")}`);
  const written = String(value ?? "");
  if (test.asks !== "nothing" && written.trim() === "") return { rows, asked: false };
  return { rows: rows.filter((row) => test.test(row[column], written)), asked: true };
}
