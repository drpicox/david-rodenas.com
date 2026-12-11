/**
 * Rows grouped by a key — a season, a month of a year, whatever two tables
 * are joined on — a group a key, in the order the first row of each came,
 * each holding its rows in the order they came. Each row is added to its
 * group as it comes, so that the rows are gone through once: copying a group
 * again for every row it gains made a step over the hours of every year take
 * a frame's time, or several, whenever a dial before it was turned.
 */
export function groupedBy<T, K>(rows: readonly T[], keyOf: (row: T) => K): ReadonlyMap<K, readonly T[]> {
  const groups = new Map<K, T[]>();
  for (const row of rows) {
    const key = keyOf(row);
    const group = groups.get(key);
    if (group === undefined) groups.set(key, [row]);
    else group.push(row);
  }
  return groups;
}
