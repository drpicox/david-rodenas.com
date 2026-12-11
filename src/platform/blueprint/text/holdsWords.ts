import type { InputPin } from "../NodeKind";

/**
 * Whether an input holds words of its own where a name is written on it: it
 * names a column of a table, or takes words a reader writes — a column to
 * draw, a name to give, a formula, a unit. A bare name written there is
 * those words, though a node is called so, as a dial is often called what it
 * sets; a wire into it names the output it comes from, after a dot. The text
 * is read so, and written so.
 */
export function holdsWords(pin: InputPin): boolean {
  return typeof pin.editor === "object" && (pin.editor.kind === "column" || pin.editor.kind === "text");
}
