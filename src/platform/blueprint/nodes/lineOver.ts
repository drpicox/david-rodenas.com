import { lineSaid } from "../lineSaid";
import { numberSaid } from "../numberSaid";
import type { StraightLine } from "../StraightLine";
import type { Column } from "../Table";

/**
 * The straight line handed to a picture, where it can be drawn over it: one
 * fitted along the picture's own x and through its own y — the days along
 * the years, over bars of the days along the years — with how much it
 * changes, said in what the picture counts, by its unit or else by the
 * name of its column; what it is, by where it was fitted; and the words a
 * caption ends with where it is drawn. Along another column, or of another,
 * it would be drawn where it does not belong, and is refused in words that
 * say which.
 */
export function lineOver(handed: unknown, x: Column, y: Column, what: string): { readonly line: StraightLine; readonly said: string; readonly fitted: string; readonly caption: string } | undefined {
  if (handed === undefined) return undefined;
  const line = handed as StraightLine;
  if (line.x !== x.name) throw new Error(`fitted line: it runs along ${line.x}, and the ${what} along ${x.name}`);
  if (line.y !== y.name) throw new Error(`fitted line: it is of ${line.y}, and the ${what} of ${y.name}`);
  const said = lineSaid(line, y.unit ?? y.name);
  const fitted = `the straight line fitted from ${numberSaid(line.from)} to ${numberSaid(line.to)}`;
  return { line, said, fitted, caption: `, and ${fitted}, ${said}` };
}
