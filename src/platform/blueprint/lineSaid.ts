import { changesAlong } from "./changesAlong";
import { numberSaid } from "./numberSaid";
import type { StraightLine } from "./StraightLine";

/**
 * How much a straight line changes for each ten of what it runs along, with
 * its sign, so that which way it goes is never left to be guessed: along the
 * years, a decade — +5.65 days a decade — and along anything else, ten of
 * it, by its name. Said in what it is counted in, where that is given.
 */
export function lineSaid(line: StraightLine, unit = line.unit): string {
  const counted = unit ? ` ${unit}` : "";
  return `${numberSaid(line.slope * 10, { signed: true })}${counted} ${changesAlong(line.x, line.from, line.to)["per-ten"].per}`;
}
