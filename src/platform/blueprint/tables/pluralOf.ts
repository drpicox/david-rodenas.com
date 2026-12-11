/**
 * The keys of the site's own tables, as a person says more than one of them.
 * No plural is made by rule of any other name, which may be a reader's own,
 * in their own language, where a rule makes no word: any, a year in Catalan,
 * is not anies.
 */
const PLURALS: ReadonlyMap<string, string> = new Map([
  ["year", "years"],
  ["month", "months"],
  ["season", "seasons"],
  ["hour", "hours"],
  ["day", "days"],
  ["station", "stations"],
  ["point", "points"],
  ["file", "files"],
  ["box", "boxes"],
  ["commit", "commits"],
]);

/**
 * More than one of what a key column names, as a person says it — some
 * years, 19 years — where the column is one of the site's own keys; and
 * nothing for any other name, which no plural is made of, so that whoever
 * says it says rows instead.
 */
export function pluralOf(name: string): string | undefined {
  return PLURALS.get(name.toLowerCase());
}
