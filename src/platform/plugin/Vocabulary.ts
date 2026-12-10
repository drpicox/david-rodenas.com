/** A word as a sentence needs it: with its article, alone, and more than one. */
export interface Noun {
  /** "a node", "an input". */
  readonly a: string;
  readonly one: string;
  readonly many: string;
}

/** Where something stands, as a sentence needs it: "the canvas", "on the canvas". */
export interface Place {
  readonly one: string;
  readonly the: string;
  readonly on: string;
}

/**
 * What the parts of a blueprint are called on a bench: the canvas's own
 * words — node, input, output, pin, wire, dial, board — or others a feature
 * brings behind a flag, for a reader who has never wired anything. Each is
 * given in every form a sentence of the bench needs, so that a sentence is
 * written once, in the phrasebook, and says whichever words a reader is told.
 */
export interface Vocabulary {
  /** A step of a blueprint, drawn as a box: a node. */
  readonly node: Noun;
  /** What a node takes, wired or written: an input. */
  readonly input: Noun;
  /** What a node gives: an output. */
  readonly output: Noun;
  /** The end of either, where a wire is drawn from: a pin. */
  readonly pin: Noun;
  /**
   * What joins an output to an input, and joining them: a wire, to wire it,
   * wired; the words that follow: wired from what feeds it, into what it
   * feeds, the wire out of what it leaves.
   */
  readonly wire: Noun & { readonly verb: string; readonly done: string; readonly from: string; readonly into: string; readonly outOf: string };
  /**
   * A value set by hand on the board, and setting it: a dial, to turn it, it
   * turns, turned; and, where words that call an input what they call a dial
   * would have it taken for one, what it is as one of the nodes of the
   * canvas, which takes no wire where an input does: a Setting box. As a dial
   * is called, where they do not.
   */
  readonly dial: Noun & { readonly verb: string; readonly does: string; readonly done: string; readonly asNode?: string };
  /** Where the blueprint is drawn. */
  readonly canvas: Place;
  /** Where the dials and the pictures stand. */
  readonly board: Place;
  /** Whether the kinds of node are called by the plain titles their own files give them, where they give one: by their own, unless it says so. */
  readonly plainTitles?: boolean;
}
