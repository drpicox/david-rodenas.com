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

/** What a picture showed, painted or greyed with the last it painted: nothing, where it showed none. */
const shown = (card: Shown | undefined) => card?.painting ?? card?.was;

/**
 * What a run after the reader's own edit did to the board that is counted:
 * the answers it moved — the pictures that stood painted, or greyed with
 * the last they painted, and show another figure or picture now — and
 * whether it brought trouble — a picture that stood, and did not fail, nor
 * was held back, does now. A picture new to the board moves no answer, nor
 * does a note, nor one painted again as it stood, a step before it mended;
 * and one new to the board that asks for its table brings no trouble, since
 * that is the next thing to do and no fright, nor does one waiting for a
 * file, which is in no trouble yet.
 *
 * @param before the board as it stood before the edit, of the nodes there are now
 */
export function runToldOf(before: readonly Shown[], after: readonly Shown[]): { readonly moved: ReadonlySet<string>; readonly trouble: boolean } {
  const then = new Map(before.map((card) => [card.node, card]));
  const stood = (card: Shown | undefined) => shown(card) !== undefined;
  return {
    moved: new Set(after.filter((card) => !card.note && card.painting !== undefined && stood(then.get(card.node)) && JSON.stringify(card.painting) !== JSON.stringify(shown(then.get(card.node)))).map((card) => card.node)),
    trouble: after.some((card) => troubled(card) && stood(then.get(card.node)) && !troubled(then.get(card.node))),
  };
}
