/**
 * Every state a blueprint was in, to step back through and forward again.
 * The edits a hand makes of one thing before it lets go — the same input
 * typed into, the same dial dragged — are kept as one, however slowly they
 * come, so undoing a slider is one step, not forty, and a year typed in is
 * one, not one a digit that keeps every row on the way back. And a state that
 * is the one it is in already, to whoever keeps it, is no step at all: an
 * Undo that changes nothing to be seen is an Undo a reader stops trusting.
 */
export class EditHistory<State> {
  private past: State[] = [];
  private future: State[] = [];
  /** What the edits under way are of, while the hand making them has not let go: the step before them is the last of the past. */
  private open: string | null = null;

  /** @param same whether two states are one to whoever keeps them, though they are two objects: a blueprint written again as it was */
  constructor(
    private present: State,
    private readonly same: (one: State, other: State) => boolean = Object.is,
  ) {}

  get now(): State {
    return this.present;
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  /**
   * A new state, a step of its own; or, with the key of the edits under way,
   * taking the place of the last of them, in the one step they make. Edits of
   * one thing that come back to where they began make no step, and one that
   * is the state already makes none either, leaving what Redo would do.
   */
  push(state: State, key?: string): void {
    if (key !== undefined && this.open === key) {
      this.present = state;
      // Open edits always stand on a step of the past: the one they began from.
      const began = this.past[this.past.length - 1] as State;
      if (this.same(state, began)) {
        this.present = began;
        this.past.pop();
        this.open = null;
      }
      return;
    }
    if (this.same(state, this.present)) return;
    this.past.push(this.present);
    this.present = state;
    this.future = [];
    this.open = key ?? null;
  }

  /** The hand that made the edits under way let go: the next edit, of whatever, is a step of its own. */
  close(): void {
    this.open = null;
  }

  undo(): State {
    const previous = this.past.pop();
    if (previous !== undefined) {
      this.future.push(this.present);
      this.present = previous;
    }
    this.open = null;
    return this.present;
  }

  redo(): State {
    const next = this.future.pop();
    if (next !== undefined) {
      this.past.push(this.present);
      this.present = next;
    }
    this.open = null;
    return this.present;
  }
}
