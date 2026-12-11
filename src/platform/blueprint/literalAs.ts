import type { Literal } from "./NodeKind";

const flagOf = (value: unknown) => value === true || value === "yes" || value === "true" || value === "on" || value === 1;

/**
 * A value written by hand, as the input takes it: a typed "12" is twelve, a
 * "yes" is true, a year chosen from a list of a column's values is words
 * where the input takes words. The run hands a node what is written on it
 * so, and so does whatever runs a step on its own, as a list of choices
 * does to say what each would give.
 */
export function literalAs(type: string, literal: Literal): unknown {
  if (type === "number") return Number(literal);
  if (type === "flag") return flagOf(literal);
  if (type === "text") return String(literal);
  return literal;
}
