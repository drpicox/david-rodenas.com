/**
 * What flows along a wire: a number, some words, a table, a graph. Each is
 * drawn in its own colour, as Unreal draws its pins, so that what fits where
 * is seen before it is tried.
 */
export interface PinType {
  readonly name: string;
  /** How it is said: "a table". */
  readonly label: string;
  /** How it is said to a reader who has never wired anything, where its own label is a programmer's: "a setting's value". */
  readonly plain?: { readonly label: string };
  /** The custom property its pins and wires are drawn in. */
  readonly colour: string;
  /** What a value of it is, in a few words: 420 rows, 816 files. */
  describe(value: unknown): string;
  /** What else it can be wired into, and how it becomes that: a graph is also the table of its files. */
  readonly becomes?: Readonly<Record<string, (value: unknown) => unknown>>;
  /**
   * Whether a hand writes it, where no wire brings one: a number, some
   * words, yes or no. A table is not written, but read from what feeds it:
   * words written where one is wanted are no table, and are never handed to
   * a run as one, nor offered to be written.
   */
  readonly writable?: boolean;
}
