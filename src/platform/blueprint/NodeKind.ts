/** A value written on a node by hand: a number, a word, or yes and no. */
export type Literal = number | string | boolean;

/** One name of a list, and how it is said. */
export interface Choice {
  readonly value: string;
  readonly label: string;
  /** What it is, in a line, where its name does not say: said under a dial that chooses it. The daily minimum at least 25 °C. */
  readonly about?: string;
  /** Whether it pools many series in one table, side by side — every station — which a dial leaves out where what it turns is drawn as one series. */
  readonly pools?: boolean;
}

/**
 * How an input is written on its node when no wire brings it: a quantity, one
 * of a list, a column of the table handed to another input of the same node,
 * some words, or yes and no.
 */
export type Editor =
  | { readonly kind: "number"; readonly min?: number; readonly max?: number; readonly step?: number; readonly show?: (value: number) => string }
  | { readonly kind: "choice"; readonly choices: readonly Choice[] }
  | { readonly kind: "column"; readonly of: string; readonly numeric?: boolean }
  /**
   * A value of a column of the table handed to another input, chosen by
   * another input: one of its values, where a test asks for one; a number in
   * its range, where a test compares numbers; words, where it asks for more.
   */
  | { readonly kind: "values"; readonly of: string; readonly column: string; readonly test: string }
  /**
   * Words, on as many lines as it asks for. Pasted, it is written whole over
   * what it holds, as a table copied from a spreadsheet is: what it holds
   * is chosen whole whenever it is reached, until a hand writes in it, so
   * that a paste takes its place, a line of it is a row however long, it
   * can be cleared at a press, and empty it holds nothing, which the node
   * asks to be given, rather than what the input starts with, unseen.
   */
  | { readonly kind: "text"; readonly lines?: number; readonly pasted?: boolean }
  | { readonly kind: "flag" };

/** What a node takes. */
export interface InputPin {
  readonly name: string;
  readonly label: string;
  /** The name of what flows into it: a table, a number. */
  readonly type: string;
  /** What it holds when nothing is wired to it and nothing written on it. Without one, it has to be given, unless it is optional. */
  readonly initial?: Literal;
  /** May be left empty: the node does without it, or chooses for itself. */
  readonly optional?: boolean;
  /** How it is written on its node; or, where what it can be depends on data, how to find out from the files the site serves. */
  readonly editor?: Editor | ((read: (path: string) => string) => Editor);
  /** What it means, for whoever points at it. */
  readonly hint?: string;
  /** Never stood for by a dial on the board: words a reader writes for whoever reads the blueprint, a picture's caption, a note's, which no one turns. */
  readonly dial?: false;
}

/** What a node gives. */
export interface OutputPin {
  readonly name: string;
  readonly label: string;
  readonly type: string;
  readonly hint?: string;
}

/** A picture a node paints: markup, drawn the same at build time and in the browser. */
export interface Painting {
  readonly html: string;
  /** What it shows, in words, for whoever does not see it. */
  readonly caption?: string;
  /**
   * Words of whoever wrote the blueprint, as they wrote them, said under the
   * picture before what it says of itself: what they would have a reader
   * see in it. A note paints no picture, and these are all it shows.
   */
  readonly words?: string;
  /** Who measured what it shows, and when: said under it. */
  readonly credits?: readonly string[];
  /** The one number it shows, where it shows one, as it says it — +5.65 — and in what: what a board says it was, once an edit changes it. */
  readonly figure?: { readonly said: string; readonly unit?: string };
}

/**
 * A figure read as a change, as a trend's are: what it is a change for, said
 * after it, and when it goes one way or the other, said after which way. A
 * decade, and each decade: +5.65 days a decade, more each decade.
 */
export interface Change {
  /** What it is a change for, said after the figure and its unit: a decade; for each ten of tm. */
  readonly per: string;
  /** When it goes one way or the other, said after more or less: each decade; as tm rises. */
  readonly over: string;
}

/** What one run of a node gives. */
export interface Ran {
  readonly outputs?: Readonly<Record<string, unknown>>;
  readonly painting?: Painting;
  /** What it chose itself where an input was left to it — the column a chart took for its x — so the node can say so. */
  readonly settled?: Readonly<Record<string, Literal>>;
  /** One line on what came out, for the node's foot, when its outputs do not say it best. */
  readonly said?: string;
  /** Of the figures it gives that are changes, by output, how each is read, for whatever shows one to say it so. */
  readonly changes?: Readonly<Record<string, Change>>;
  /**
   * What the value an input was handed means, by input, as this run took it,
   * where more than the list it was chosen from decides that: torrid nights,
   * counted with the threshold moved to 22, are the daily minimum at least
   * 22 °C. A dial that turns the input says it under it, in place of what
   * the list says of the value alone.
   */
  readonly means?: Readonly<Record<string, string>>;
}

/**
 * Inputs of a node written again because another was: what to write on each
 * — nothing, to rub one out — and what the node asked before, and does now,
 * in its own words. An input a dial turns, and nothing else, is written on
 * the dial; where nothing is to be written, the dial holds what the input
 * starts with.
 */
export interface Refit {
  readonly values: Readonly<Record<string, Literal | undefined>>;
  /** What it asked before: whole equals yes. */
  readonly was: string;
  /** What it does now: year is at least 2007, keeping every row. */
  readonly now: string;
}

/** What a node is handed besides its inputs: the files the site serves, by the path the browser asks for them at. */
export interface RunContext {
  read(path: string): string;
  /** How the figure a wire brings into an input is read, where the node it comes from says it is a change: a trend's, a decade. */
  changeOf?(input: string): Change | undefined;
}

/** What a node is for, which is how it is coloured and where its results go: data coming in, a step, a statistic, a picture, a dial on the board, a note. */
export type Role = "source" | "step" | "statistic" | "paint" | "dial" | "note";

/**
 * A kind of node: what it takes, what it gives, and the pure function from
 * one to the other. A feature brings the kinds about its own data; the frame
 * brings the ones every blueprint needs. Written once, a kind is a box on the
 * canvas, a line of a blueprint's text, and a step of the still the build
 * draws, all at once.
 */
export interface NodeKind {
  /** The word a blueprint's text calls it by. */
  readonly name: string;
  readonly title: string;
  readonly role: Role;
  /** The shelf of the menu it is found on: The source, Weather, Tables… */
  readonly shelf: string;
  /** One line on what it does, for the menu and for whoever points at it. */
  readonly summary: string;
  /**
   * What else a reader may look for it by, where its title is not what they
   * would type: what a spreadsheet, or everyday speech, calls what it does —
   * filter, for Keep rows; chart, for Bars. Each one word, in lower case.
   */
  readonly words?: readonly string[];
  /**
   * What it is called, and said, for a reader who has never wired anything,
   * where its own words are a programmer's: Bar chart, for Bars; a summary
   * that says box where this one says node. A bench told plain words says
   * these; the text of a blueprint, and every other bench, its own.
   */
  readonly plain?: { readonly title?: string; readonly shelf?: string; readonly summary?: string };
  /**
   * The kind said as a step, in a sentence any reader follows, for a bench
   * that lists a blueprint as steps rather than drawing it: what it does to
   * the rows it is handed, with a blank where an input of its own fills it,
   * as {column}, and a part in brackets said only where every input it
   * names holds something — Keep the rows where {column} {is}[ {value}]. The
   * table the step before hands it goes unsaid, as the steps follow one
   * another (`handedInputOf`); whatever else it has to be given is said,
   * both tables of a kind handed two among it. A yes or no holds its label
   * where it is yes and nothing where it is no, so it stands in brackets:
   * Draw a dot for each row, {y} against {x}[, with the {fit}]. A kind
   * without one is said by its title and its inputs' labels.
   */
  readonly sentence?: string;
  /**
   * A kind on trial: offered in the menu, and among what could come next,
   * only while this flag is on. It runs either way, so a blueprint that
   * names it works for every reader.
   */
  readonly flag?: string;
  /**
   * The input whose value a picture shows as it is handed it — a number, a
   * table, as it comes — so that what it shows is worked out by whatever
   * feeds that input, not by the picture: where How is this worked out?,
   * asked under it, takes a reader. A picture that draws what it is handed,
   * a chart of a table, works out what it shows itself, and says nothing.
   */
  readonly shows?: string;
  /**
   * A picture of one series, a mark for each x — bars, a line — which a
   * table of many series side by side jumbles, every station's years stood
   * on one another; unless the input named, where there is one, splits them.
   * A dial whose node it is drawn from offers nothing that pools many.
   */
  readonly oneSeries?: { readonly unless?: string };
  readonly inputs: readonly InputPin[];
  readonly outputs: readonly OutputPin[];
  /** Handed every input, settled; throws, in words, what it could not do. */
  run(inputs: Readonly<Record<string, unknown>>, context: RunContext): Ran;
  /**
   * Its other inputs, written again when one is written by hand, where they
   * make sense only with it: a filter given another column starts by keeping
   * every row of it, rather than asking of the new column what it asked of
   * the old one and keeping none; given a test its value keeps no row under,
   * it lets the value go. Handed the input written, every value written on
   * the node with the new one among them — not one a wire brings — and what
   * the node was handed when it last ran, which is nothing where it has not.
   * Gives what to write on each input it refits, and what the node asked
   * before and does now, in its own words; or nothing, where nothing else
   * changes. The kind says it, so that whichever bench the hand is at writes
   * it, and says it, and none has to know the kind.
   */
  refit?(pin: string, values: Readonly<Record<string, Literal>>, handed: Readonly<Record<string, unknown>>): Refit | undefined;
}
