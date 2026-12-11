/** The small changes a run of the mutation tool makes, file by file; how many the files named offer, made or not, and in how many files; and the names that named no file. */
export interface MutationPlan<Change> {
  readonly tried: readonly { readonly file: string; readonly changes: readonly Change[] }[];
  readonly offered: { readonly changes: number; readonly files: number };
  readonly unnamed: readonly string[];
}

/** At most `count` of a list: all of it, or the first, the last, and evenly between. */
function evenly<Item>(list: readonly Item[], count: number): Item[] {
  if (list.length <= count) return [...list];
  return Array.from({ length: count }, (_, index) => list[count === 1 ? 0 : Math.round((index * (list.length - 1)) / (count - 1))]).filter((one): one is Item => one !== undefined);
}

/** Whether a name names a file: its path, the end of it, or a folder's, whole names between slashes. */
const names = (name: string, file: string) => `/${file}/`.includes(`/${name}/`);

/**
 * Which of the small changes the changed lines offer a run makes: in the
 * files named, where any are, and at most `most` in all, shared out one at a
 * time to each file in turn while it has any left, so that a file with few
 * leaves the rest to those with more, where an even share each left them
 * unmade. Where fewer are left to share than files to take one, they go to
 * files spread evenly among those, and a file's own changes are chosen the
 * same way, the first, the last, and evenly between, so that nothing is left
 * out for coming last. A name that names no file whose lines changed is
 * said, rather than taken for a file with nothing on its lines to break.
 */
export function mutationPlanOf<Change>(offered: readonly { readonly file: string; readonly changes: readonly Change[] }[], asked: { readonly only: readonly string[]; readonly most: number }): MutationPlan<Change> {
  const named = asked.only.length === 0 ? offered : offered.filter(({ file }) => asked.only.some((name) => names(name, file)));
  const shares = named.map(() => 0);
  for (let left = asked.most; left > 0; ) {
    const open = named.flatMap(({ changes }, at) => ((shares[at] ?? 0) < changes.length ? [at] : []));
    if (open.length === 0) break;
    const turn = evenly(open, left);
    for (const at of turn) shares[at] = (shares[at] ?? 0) + 1;
    left -= turn.length;
  }
  return {
    tried: named.map(({ file, changes }, at) => ({ file, changes: evenly(changes, shares[at] ?? 0) })).filter(({ changes }) => changes.length > 0),
    offered: { changes: named.reduce((sum, { changes }) => sum + changes.length, 0), files: named.filter(({ changes }) => changes.length > 0).length },
    unnamed: asked.only.filter((name) => !offered.some(({ file }) => names(name, file))),
  };
}
