/** What is counted of a picture of the board: what it stands for, whether it is painted, or was, or why not. */
interface Shown {
  readonly node: string;
  readonly painting?: unknown;
  readonly was?: unknown;
  readonly problem?: string;
  readonly held?: unknown;
  readonly note?: boolean;
}

const troubled = (card: Shown | undefined) => card?.problem !== undefined || card?.held !== undefined;

/**
 * What a run after the reader's own edit did to the board that is counted:
 * whether an answer moved — a picture that stood painted, or greyed with the
 * last it painted, shows another figure or picture now (`changedOf`) — and
 * whether it brought trouble — a picture that did not fail, nor was held
 * back, before, does now, new to the board or not. A picture new to the
 * board moves no answer, nor does a note; one waiting for a file is in no
 * trouble yet.
 *
 * @param before the board as it stood before the edit, of the nodes there are now
 */
export function runToldOf(before: readonly Shown[], after: readonly Shown[], changed: ReadonlySet<string>): { readonly moved: boolean; readonly trouble: boolean } {
  const then = new Map(before.map((card) => [card.node, card]));
  const stood = (card: Shown | undefined) => card?.painting !== undefined || card?.was !== undefined;
  return {
    moved: after.some((card) => !card.note && card.painting !== undefined && changed.has(card.node) && stood(then.get(card.node))),
    trouble: after.some((card) => troubled(card) && !troubled(then.get(card.node))),
  };
}
