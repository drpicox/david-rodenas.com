/** What is known of the working tree when a session starts: its tree; HEAD, the commit before it and what it holds, when there is a HEAD; the trees found green, each on a commit; and the last red the checks remember. */
export interface TreeKnown {
  readonly tree: string;
  readonly head?: { readonly commit: string; readonly parent: string; readonly tree: string };
  readonly green: { has(on: string, tree: string): boolean };
  readonly red?: { readonly on: string; readonly tree: string; readonly red: string };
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
 * known red and what was red, or not checked yet. A tree is green or red on
 * the commit it is made on, since the history's checks count what changed
 * since: the working tree is one more commit on HEAD, or, holding nothing HEAD
 * does not, HEAD itself, as it was committed on the commit before it. What is
 * remembered of another tree, or of this one on another commit, says nothing
 * of it.
 */
export function workingTreeSaid(known: TreeKnown): string {
  const atHead = known.head?.tree === known.tree;
  const on = (atHead ? known.head?.parent : known.head?.commit) ?? "";
  const subject = `The working tree${atHead ? ", the same as HEAD's," : ""}`;
  const tree = `(tree ${known.tree.slice(0, 7)})`;
  if (known.green.has(on, known.tree)) return `${subject} is known green ${tree}: the type check and the tests passed on it.`;
  if (known.red?.on === on && known.red.tree === known.tree) return `${subject} is known red ${tree}: ${gistOf(known.red.red)}`;
  return `${subject} has not been checked ${tree}: a commit, a push or the end of a turn will check it.`;
}
