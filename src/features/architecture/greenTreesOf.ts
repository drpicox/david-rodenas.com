/** How many trees found green are remembered: days of commits and stops, in a file of a few kilobytes. */
const KEPT = 300;

/**
 * The trees found green, each on the commit it was checked on, as the file in
 * `.git` that remembers them reads: one a line, the commit and the tree, the
 * newest last. A tree is green on a commit, not by itself: the history's
 * checks count what changed since the commit a tree is made on, so the same
 * files to the byte can be red on another — after a revert, an amend that
 * changes them, a commit taken onto another line. Found green again, a tree
 * is remembered once, as the newest, and only the last three hundred are
 * kept, the oldest forgotten first. A line with a tree alone, as the check
 * once wrote, says nothing of the commit it was checked on, and is not
 * trusted.
 */
export function greenTreesOf(text: string): { has(on: string, tree: string): boolean; with(on: string, tree: string): string } {
  const lines = text.split("\n").filter(Boolean);
  const lineOf = (on: string, tree: string) => `${on} ${tree}`;
  return {
    has: (on, tree) => tree !== "" && lines.includes(lineOf(on, tree)),
    with: (on, tree) => `${[...lines.filter((kept) => kept !== lineOf(on, tree)), lineOf(on, tree)].slice(-KEPT).join("\n")}\n`,
  };
}
