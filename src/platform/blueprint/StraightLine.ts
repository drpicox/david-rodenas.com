/**
 * The straight line least squares fit through a column along another: what
 * a trend works out, as a line, so that a picture of the same two columns
 * draws it over what it was fitted through, where the words around the
 * picture promise it, rather than only as a number on the board.
 */
export interface StraightLine {
  /** The column it runs along: year, most often. */
  readonly x: string;
  /** The column it is fitted through. */
  readonly y: string;
  /** What that column is counted in, where it says. */
  readonly unit?: string;
  readonly slope: number;
  readonly intercept: number;
  /** The first and the last x it was fitted through: it is drawn between them, and no further, since it says nothing of the rest. */
  readonly from: number;
  readonly to: number;
}
