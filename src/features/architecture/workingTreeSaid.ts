/** What is known of the working tree when a session starts: its tree, whether it is HEAD's, whether it was found green, and the last red the checks remember. */
export interface TreeKnown {
  readonly tree: string;
  readonly atHead: boolean;
  readonly green: boolean;
  readonly red?: { readonly tree: string; readonly red: string };
}

/** The first two lines of what was red: what failed, and the first thing it said. */
const gistOf = (red: string) =>
  red
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(" ");

/**
 * How the working tree stands, said when a session starts, from what the
 * checks remember and nothing else, since a check takes a while: known green,
 * known red and what was red, or not checked yet. A red remembered of another
 * tree says nothing of this one.
 */
export function workingTreeSaid(known: TreeKnown): string {
  const subject = `The working tree${known.atHead ? ", the same as HEAD's," : ""}`;
  const tree = `(tree ${known.tree.slice(0, 7)})`;
  if (known.green) return `${subject} is known green ${tree}: the type check and the tests passed on it.`;
  if (known.red?.tree === known.tree) return `${subject} is known red ${tree}: ${gistOf(known.red.red)}`;
  return `${subject} has not been checked ${tree}: a commit, a push or the end of a turn will check it.`;
}
