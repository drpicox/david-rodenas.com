/**
 * Where a key is pressed: on the canvas itself; on a control inside it, a
 * button or a box to tick; in a field, somewhere what is typed or chosen is
 * written into the blueprint — a field words are written in, a list; or in a
 * panel open over the canvas, every key pressed in which is its own.
 */
export type KeyedOn = "canvas" | "control" | "field" | "panel";

/** What a key asks of the canvas. */
export type KeyCommand = "add" | "fit" | "remove" | "undo" | "redo" | "duplicate" | "all" | "let-go";

/** A key as a hand pressed it: which, what was held with it, and whether a word was being composed with it. A keyboard event is one. */
export interface KeyPressed {
  readonly key: string;
  readonly shiftKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
  readonly isComposing?: boolean;
}

/** The keys held with Ctrl, or with Cmd on a Mac; Z with Shift as well redoes. */
const WITH_COMMAND = new Map<string, KeyCommand>([
  ["z", "undo"],
  ["y", "redo"],
  ["d", "duplicate"],
  ["a", "all"],
]);
/** The keys pressed alone, or with Shift: Unreal's and Blender's. */
const ALONE = new Map<string, KeyCommand>([
  [" ", "add"],
  ["a", "add"],
  ["f", "fit"],
]);

/**
 * What a key means on the canvas, decided once for every hand that asks.
 * Tab is never taken, wherever it is pressed: the keyboard leaves the canvas
 * as it came, as it would anywhere on the web, and a canvas that kept it
 * would be a trap. Escape lets go, wherever it is pressed: one thing at a
 * time, the keyboard in a field among them, which it leaves first, as a
 * reader on the whole window expects before it gives the window back — but
 * not while a word is being composed, which is all Escape gives up then. A
 * field keeps every other key typed into it but Undo and Redo, which are the
 * bench's there too: what was typed in it since it was last left is one step
 * of the bench's, which Undo takes back whole, where the field's own would
 * take back a letter of it and leave the blueprint as the typing made it. A
 * panel keeps every key but Escape, Undo too: what Undo would take back stands
 * under it, out of sight, and what is written there, the text of the
 * blueprint, is not the blueprint until it is applied. A control keeps the
 * space bar, which presses it there as anywhere; the keys
 * no control is worked with — Delete, Ctrl and a letter — mean on a control
 * what they mean on the canvas. A key held with Alt is the browser's: with a
 * letter, its menu, or on some keyboards another letter.
 */
export function keyCommandOf(pressed: KeyPressed, on: KeyedOn): KeyCommand | null {
  const key = pressed.key.toLowerCase();
  if (pressed.isComposing || key === "tab") return null;
  if (key === "escape") return "let-go";
  if (on === "panel") return null;
  if (on !== "field" && (key === "delete" || key === "backspace")) return "remove";
  if (pressed.altKey) return null;
  if (pressed.ctrlKey || pressed.metaKey) {
    const command = key === "z" && pressed.shiftKey ? "redo" : (WITH_COMMAND.get(key) ?? null);
    return on !== "field" || command === "undo" || command === "redo" ? command : null;
  }
  if (on === "field" || (on === "control" && key === " ")) return null;
  return ALONE.get(key) ?? null;
}
