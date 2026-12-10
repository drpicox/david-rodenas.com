/** How many trees found green are remembered: days of commits and stops, in a file of a few kilobytes. */
const KEPT = 300;

/**
 * The trees found green, as the file in `.git` that remembers them reads: one
 * tree a line, the newest last. A tree found green is remembered once, as the
 * newest, and only the last three hundred are kept, the oldest forgotten
 * first. The check once remembered only the last state it found green, a
 * single tree with nothing after it, which reads as one.
 */
export function greenTreesOf(text: string): { has(tree: string): boolean; with(tree: string): string } {
  const trees = text.split("\n").filter(Boolean);
  return {
    has: (tree) => tree !== "" && trees.includes(tree),
    with: (tree) => `${[...trees.filter((kept) => kept !== tree), tree].slice(-KEPT).join("\n")}\n`,
  };
}
