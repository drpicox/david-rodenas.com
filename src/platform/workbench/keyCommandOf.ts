/**
 * Where a key is pressed: on the canvas itself; on a control inside it, a
 * button or a box to tick; or in a field, somewhere every key pressed is its
 * own — a field words are written in, a list, a panel open over the canvas.
 */
export type KeyedOn = "canvas" | "control" | "field";

/** What a key asks of the canvas. */
export type KeyCommand = "add" | "fit" | "remove" | "undo" | "redo" | "duplicate" | "all" | "let-go";

/** A key as a hand pressed it: which, and what was held with it. A keyboard event is one. */
export interface KeyPressed {
  readonly key: string;
  readonly shiftKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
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
 * would be a trap. A field keeps every key typed into it, and a control the
 * space bar, which presses it there as anywhere; the keys no control is
 * worked with — Delete, Escape, Ctrl and a letter — mean on a control what
 * they mean on the canvas. A key held with Alt is the browser's: with a
 * letter, its menu.
 */
export function keyCommandOf(pressed: KeyPressed, on: KeyedOn): KeyCommand | null {
  const key = pressed.key.toLowerCase();
  if (on === "field" || key === "tab") return null;
  if (key === "escape") return "let-go";
  if (key === "delete" || key === "backspace") return "remove";
  if (pressed.altKey) return null;
  if (pressed.ctrlKey || pressed.metaKey) return key === "z" && pressed.shiftKey ? "redo" : (WITH_COMMAND.get(key) ?? null);
  if (on === "control" && key === " ") return null;
  return ALONE.get(key) ?? null;
}
