import type { Literal } from "../../blueprint/NodeKind";
import type { Resolved } from "../../blueprint/run/resolvedEditor";
import { type Control, type ControlOptions, controlFor } from "./controlFor";

/** An input as a row of a bench shows it: how it is written, what it holds, the control's own options, and what stands beside the control, built with it. */
export interface InputShown {
  readonly editor: Resolved;
  readonly value: Literal | undefined;
  readonly options: ControlOptions;
  readonly beside?: () => readonly HTMLElement[];
}

/** What the keyboard can be on in a control, to be found again in one built in its place. */
const REACHED = "select, input, textarea, button";

/**
 * Where an input is written by hand, in a node on the canvas, in the module
 * the display is asked about, or as a dial on the board: the control its
 * editor asks for, kept while the input is written the same way, and shown
 * what it holds. Written another way — a filter's values once its column is
 * another, a dial once what it turns is — it is built again, even under a
 * hand: a list, a box or a slider has no caret to lose, and the one there
 * could not show what the input holds now, a value it offers no place for.
 * Only a field a hand is typing in is kept, written the same way, since one
 * built in its place would take the caret from under it; and the keyboard
 * in a control built again is handed to what stands where it was. A control
 * taken away is heard no more: whatever it tells as it goes was written
 * before what took it away, which Undo may have taken back.
 */
export class InputRow {
  private control: Control | null = null;
  private editor: Resolved | null = null;
  private signature = "";

  /** @param element the cell the control stands in, and nothing else */
  constructor(readonly element: HTMLElement) {}

  show({ editor, value, options, beside }: InputShown): void {
    // What the node settled on is said in a list, or a field's grey, as is what a list calls nothing; and a dial's name names its control, which another name would leave misnamed.
    const signature = JSON.stringify([editor, options.settled ?? null, options.nothing ?? null, options.label]);
    const page = this.element.ownerDocument;
    const held = page.activeElement instanceof HTMLElement && this.element.contains(page.activeElement) ? page.activeElement : null;
    // A field the keyboard is in is where a hand types, whose caret is lost with it.
    const typing = held !== null && (held.matches("textarea") || held.matches('input:not([type]), input[type="text"], input[type="number"]'));
    if (this.control && (signature === this.signature || (typing && editor.kind === this.editor?.kind))) return this.control.show(value);
    const control: Control = controlFor(editor, value, { ...options, changed: (written, done) => this.control === control && options.changed(written, done) });
    this.element.replaceChildren(control.element, ...(beside?.() ?? []));
    [this.control, this.editor, this.signature] = [control, editor, signature];
    if (!held) return;
    const reachable = [...this.element.querySelectorAll<HTMLElement>(REACHED)];
    (reachable.find((each) => each.getAttribute("aria-label") === held.getAttribute("aria-label")) ?? reachable[0])?.focus({ preventScroll: true });
  }

  /** Nothing written here by hand: a wire writes the input, or another thing stands in the cell. The next input shown is built anew. */
  clear(): void {
    this.element.replaceChildren();
    [this.control, this.editor, this.signature] = [null, null, ""];
  }
}
