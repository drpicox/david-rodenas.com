/**
 * The mean of a column for each key — of each month, of each cell of a heat
 * map, of each day of the calendar — leaving out what holds nothing, and no
 * mean at all of a key none of whose rows holds a number; the keys in the
 * order their first number came. Each number is added to its key's sum as it
 * comes, in the order it came, as every such mean was worked out before it
 * was said once, here, so that no figure a page draws moves in its last digit.
 */
export function meansBy<T, K>(rows: readonly T[], keyOf: (row: T) => K, valueOf: (row: T) => unknown): ReadonlyMap<K, number> {
  const sums = new Map<K, { sum: number; count: number }>();
  for (const row of rows) {
    const value = valueOf(row);
    if (typeof value !== "number") continue;
    const key = keyOf(row);
    let kept = sums.get(key);
    if (kept === undefined) sums.set(key, (kept = { sum: 0, count: 0 }));
    kept.sum += value;
    kept.count += 1;
  }
  return new Map([...sums].map(([key, { sum, count }]) => [key, sum / count]));
}
