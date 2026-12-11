import type { Change } from "../NodeKind";

/** Which way a change goes, in words a reader need not work out from a sign: more each decade, less each decade, the same each decade. */
export function wayOf(value: number, change: Change): string {
  const way = value > 0 ? "more" : value < 0 ? "less" : "the same";
  return `${way} ${change.over}`;
}
