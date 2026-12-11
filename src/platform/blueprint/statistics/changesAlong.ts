import type { Change } from "../NodeKind";
import { numberSaid } from "../numberSaid";

/**
 * How the three figures of a straight line along a column are read as
 * changes: for each ten of it, for each one, and over all it was fitted
 * through. Along the years, ten are a decade, and which way each goes is
 * said by when — more each decade, less each year, more in 2025 than in
 * 2006; along anything else, by its name, and as it rises.
 */
export function changesAlong(x: string, from: number, to: number): Readonly<Record<"per-ten" | "slope" | "change", Change>> {
  const [first, last] = [numberSaid(from), numberSaid(to)];
  if (x === "year") {
    return {
      "per-ten": { per: "a decade", over: "each decade" },
      slope: { per: "a year", over: "each year" },
      change: { per: `from ${first} to ${last}`, over: `in ${last} than in ${first}` },
    };
  }
  const rises = `as ${x} rises`;
  return {
    "per-ten": { per: `for each ten of ${x}`, over: rises },
    slope: { per: `for each one of ${x}`, over: rises },
    change: { per: `from ${first} to ${last} of ${x}`, over: rises },
  };
}
