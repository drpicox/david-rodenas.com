/**
 * The commits a push sends, from the lines git hands the hook before a push:
 * for each ref, the ref and the commit it is pushed from, then the ref and the
 * commit it is pushed to. A ref being deleted is pushed from a commit of
 * zeros, and sends nothing. A commit pushed to two refs is named once.
 */
export function pushedTipsOf(lines: string): string[] {
  const tips = lines
    .split("\n")
    .map((line) => line.trim().split(/\s+/)[1] ?? "")
    .filter((sha) => /^[0-9a-f]+$/.test(sha) && !/^0+$/.test(sha));
  return [...new Set(tips)];
}
