/** A state, and the words of the step that made it: what Undo takes back, once it is the state undone. */
interface Step<State> {
  readonly state: State;
  readonly said: string;
}

/**
 * Every state a blueprint was in, to step back through and forward again,
 * each with the words of the step that made it, so that Undo can say what
 * it would take back before it is pressed, and what it took once it was.
 * The edits a hand makes of one thing before it lets go — the same input
 * typed into, the same dial dragged — are kept as one, however slowly they
 * come, so undoing a slider is one step, not forty, and a year typed in is
 * one, not one a digit that keeps every row on the way back. And a state that
 * is the one it is in already, to whoever keeps it, is no step at all: an
 * Undo that changes nothing to be seen is an Undo a reader stops trusting.
 */
export class EditHistory<State> {
  private past: Step<State>[] = [];
  private future: Step<State>[] = [];
  private present: Step<State>;
  /** What the edits under way are of, while the hand making them has not let go: the step before them is the last of the past. */
  private open: string | null = null;

  /**
   * @param same whether two states are one to whoever keeps them, though they are two objects: a blueprint written again as it was
   * @param said a step in words, from the state before it to the state it made, where it is not given its own
   */
  constructor(
    present: State,
    private readonly same: (one: State, other: State) => boolean = Object.is,
    private readonly said: (from: State, to: State) => string = () => "",
  ) {
    this.present = { state: present, said: "" };
  }

  get now(): State {
    return this.present.state;
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  /** What Undo would take back, in words: nothing, where there is nothing to take back. */
  get undoing(): string {
    return this.canUndo ? this.present.said : "";
  }

  /** What Redo would do again, in words: nothing, where there is nothing to do again. */
  get redoing(): string {
    return this.future.at(-1)?.said ?? "";
  }

  /**
   * A new state, a step of its own; or, with the key of the edits under way,
   * taking the place of the last of them, in the one step they make, said
   * from where they began. Edits of one thing that come back to where they
   * began make no step, and one that is the state already makes none either,
   * leaving what Redo would do.
   *
   * @param words the step in words, where whoever made it knows them better than the states say: Reset, a blueprint written by an agent
   */
  push(state: State, key?: string, words?: string): void {
    if (this.joins(key)) {
      // Open edits always stand on a step of the past: the one they began from.
      const began = this.past[this.past.length - 1] as Step<State>;
      if (this.same(state, began.state)) {
        this.present = began;
        this.past.pop();
        this.open = null;
        return;
      }
      this.present = { state, said: words ?? this.said(began.state, state) };
      return;
    }
    if (this.same(state, this.present.state)) return;
    this.past.push(this.present);
    this.present = { state, said: words ?? this.said(this.present.state, state) };
    this.future = [];
    this.open = key ?? null;
  }

  /** Whether an edit of what `key` names would be one step with the edits under way, rather than a step of its own: the same thing, and the hand has not let go. */
  joins(key: string | undefined): boolean {
    return key !== undefined && this.open === key;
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
    return this.present.state;
  }

  redo(): State {
    const next = this.future.pop();
    if (next !== undefined) {
      this.past.push(this.present);
      this.present = next;
    }
    this.open = null;
    return this.present.state;
  }
}
