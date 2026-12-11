import { sentenceText } from "../../../platform/blueprint/sentenceText";
import type { SentencePart } from "../../../platform/blueprint/sentenceOf";
import { el } from "../../../platform/browser/el";
import { type InputShown, InputRow } from "../../../platform/workbench/browser/InputRow";

/** A step as the list shows it: its number, its sentence, the controls its blanks are written with, and what it gave. */
export interface StepShown {
  readonly number: number;
  /** Its kind's sentence, each blank filled with what it holds (`sentenceOf`). */
  readonly parts: readonly SentencePart[];
  /** How each blank a hand writes is written, by the blank's name: one with none reads as what it holds — the step a table comes from. */
  readonly controls: ReadonlyMap<string, InputShown>;
  /** What it gave, or why it gave nothing, in words: said under it. */
  readonly gave: string;
  /** Whether that is trouble to mend, rather than what it gave or a file on its way. */
  readonly trouble: boolean;
  /** A picture of what it worked out, drawn under what it gave: a trend's dots and the line it fits through them. */
  readonly picture?: string;
}

/** A piece of a sentence as it is drawn: words as they read, or a blank a hand writes. */
type Piece = { readonly words: string } | { readonly blank: string };

/**
 * The pieces of a sentence: each blank with a control a piece of its own,
 * and everything between two of them words, as the sentence reads them; a
 * part in brackets left unsaid is no piece. A blank a sentence says twice —
 * a bar for each year, where they stand one year after another — is
 * written where it is said first, and read as what it holds after: one
 * value, one place to change it.
 */
function piecesOf(parts: readonly SentencePart[], controls: ReadonlyMap<string, InputShown>): Piece[] {
  const pieces: Piece[] = [];
  const written = new Set<string>();
  let words: SentencePart[] = [];
  const said = () => {
    const text = sentenceText(words);
    if (text) pieces.push({ words: text });
    words = [];
  };
  const walk = (list: readonly SentencePart[]) => {
    for (const part of list) {
      if ("run" in part) {
        if (part.said) walk(part.run);
      } else if ("blank" in part && controls.has(part.blank) && !written.has(part.blank)) {
        said();
        written.add(part.blank);
        pieces.push({ blank: part.blank });
      } else words.push(part);
    }
  };
  walk(parts);
  said();
  return pieces;
}

/**
 * One step of a blueprint read as a list: its number, and its sentence,
 * whose words in a box are what it is told, written there — a list of the
 * table's columns, a list of a column's values — and the rest as it reads;
 * under it what it gave, and a trend's dots with its line. Drawn again in
 * place as the blueprint changes: a sentence that reads the same pieces is
 * written over, keeping every control a hand is on, and one whose pieces
 * changed — a filter's value no longer asked for — is built again, the
 * keyboard handed to the control of the same blank where it stands still.
 */
export class StepCard {
  readonly element: HTMLLIElement;
  private readonly number = el("span", { class: "st-number", "aria-hidden": "true" });
  private readonly sentence = el("p", { class: "st-sentence" });
  private readonly gave = el("p", { class: "st-gave" });
  private readonly picture = el("div", { class: "st-picture" });
  /** The cell each blank's control stands in, kept from one drawing to the next, by the blank's name. */
  private readonly rows = new Map<string, InputRow>();
  private shape = "";
  private drawn: string | undefined;

  constructor(readonly node: string) {
    // Reachable by the list, not by Tab: a reader taken to a step is put on it, and moves on from there.
    this.element = el("li", { class: "st-step", "data-node": node, tabindex: -1 }, this.number, el("div", { class: "st-body" }, this.sentence, this.gave, this.picture));
  }

  show(shown: StepShown): void {
    this.number.textContent = String(shown.number);
    const pieces = piecesOf(shown.parts, shown.controls);
    const shape = JSON.stringify(pieces);
    if (shape !== this.shape) this.build(pieces);
    for (const [blank, row] of this.rows) {
      const control = shown.controls.get(blank);
      if (control) row.show(control);
    }
    this.gave.textContent = shown.gave;
    this.gave.classList.toggle("trouble", shown.trouble);
    this.gave.hidden = shown.gave === "";
    if (shown.picture !== this.drawn) {
      this.drawn = shown.picture;
      this.picture.innerHTML = shown.picture ?? "";
    }
    this.picture.hidden = shown.picture === undefined;
  }

  /** The sentence written anew, piece by piece: each blank's cell the one it had, and the keyboard back on the blank it was on. */
  private build(pieces: readonly Piece[]): void {
    const page = this.element.ownerDocument;
    const held = [...this.rows].find(([, row]) => row.element.contains(page.activeElement))?.[0];
    const blanks = new Set(pieces.flatMap((piece) => ("blank" in piece ? [piece.blank] : [])));
    for (const [blank, row] of this.rows)
      if (!blanks.has(blank)) {
        row.clear();
        this.rows.delete(blank);
      }
    this.sentence.replaceChildren(
      ...pieces.map((piece) => {
        if ("words" in piece) return piece.words;
        const row = this.rows.get(piece.blank) ?? new InputRow(el("span", { class: "st-blank", "data-blank": piece.blank }));
        this.rows.set(piece.blank, row);
        return row.element;
      }),
    );
    this.shape = JSON.stringify(pieces);
    if (held !== undefined) this.rows.get(held)?.element.querySelector<HTMLElement>("select, input, textarea, button")?.focus({ preventScroll: true });
  }
}
