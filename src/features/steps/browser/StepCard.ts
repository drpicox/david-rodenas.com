import { sentenceText } from "../../../platform/blueprint/sentences/sentenceText";
import type { SentencePart } from "../../../platform/blueprint/sentences/sentenceOf";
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
  /** Where nothing it gives goes on to a picture of the board, that it changes no answer, in words: said under what it gave, the step drawn dashed, as the canvas draws its node. */
  readonly quiet?: string;
  /** A picture of what it worked out, drawn under what it gave: a trend's dots and the line it fits through them; empty, the room it will take, before it has. */
  readonly picture?: string;
  /** Whether the picture is the last one it drew, kept while it cannot answer anew: drawn faint, as the board draws its last answer. */
  readonly stale?: boolean;
  /** Why a reader was taken to it, said over its sentence while they are: an answer asked how it is worked out, or a picture it holds back. */
  readonly told?: string;
  /** Its own title, where the page or a reader wrote one, said over its sentence: the name the list then calls it by wherever it names it. */
  readonly name?: string;
  /** What a step a reader put in hands what it gives on to: the line's words, and each step that reads it, by name. */
  readonly applies?: { readonly said: string; readonly to: readonly Applied[] };
  /** The button under it that opens what can be put in after it: its words and its title. None, where nothing can come after it. */
  readonly add?: { readonly label: string; readonly about: string };
  /** The title of the button beside it that opens what else can be done with it. */
  readonly more?: string;
}

/** A step that reads what a step hands on, by its name, and how it is taken off that step, where it can be: what its ✕ says it does, and does. */
export interface Applied {
  readonly name: string;
  readonly off?: { readonly about: string; readonly act: () => void };
}

/** What the buttons of a step open, which the list opens in the step's place: what can be put in after it, and what else can be done with it. */
export interface CardHands {
  add(card: StepCard): void;
  more(card: StepCard): void;
}

/** Words as they read, or a blank a hand writes: a yes or no, written as a box to tick, with its words beside it. */
type Plain = { readonly words: string } | { readonly blank: string; readonly flag?: true };

/** A piece of a sentence as it is drawn: words, a blank, or a part in brackets, said or not. */
type Piece = Plain | { readonly run: readonly Plain[]; readonly said: boolean };

/**
 * The pieces of a sentence: each blank with a control a piece of its own,
 * and everything between two of them words, as the sentence reads them. A
 * blank a sentence says twice — a bar for each year, where they stand one
 * year after another — is written where it is said first, and read as what
 * it holds after: one value, one place to change it. A part in brackets is
 * a piece of its own, said or not: one left unsaid is offered all the same
 * where a hand writes every blank in it, so that a blank rubbed out, a
 * choice of nothing, a box unticked, a filter's value its test asks for and
 * has not got, can be written again where it was; and one that names what
 * no hand writes there, the line a wire brings, says nothing until it is.
 */
function piecesOf(parts: readonly SentencePart[], controls: ReadonlyMap<string, InputShown>): Piece[] {
  const written = new Set<string>();
  const plain = (list: readonly SentencePart[]): Plain[] => {
    const pieces: Plain[] = [];
    let words: SentencePart[] = [];
    const said = () => {
      const text = sentenceText(words);
      if (text) pieces.push({ words: text });
      words = [];
    };
    for (const part of list) {
      if (!("blank" in part) || !controls.has(part.blank) || written.has(part.blank)) {
        words.push(part);
        continue;
      }
      said();
      written.add(part.blank);
      pieces.push(controls.get(part.blank)?.editor.kind === "flag" ? { blank: part.blank, flag: true } : { blank: part.blank });
    }
    said();
    return pieces;
  };
  const pieces: Piece[] = [];
  let between: SentencePart[] = [];
  const said = () => {
    pieces.push(...plain(between));
    between = [];
  };
  for (const part of parts) {
    if (!("run" in part)) {
      between.push(part);
      continue;
    }
    said();
    const offered = part.said || part.run.every((each) => !("blank" in each) || controls.has(each.blank));
    if (offered) pieces.push({ run: plain(part.run), said: part.said });
  }
  said();
  return pieces;
}

/** How the pieces are laid out, whatever is said: a part in brackets said or not stands where it stood, so that a box in it is not built again under the hand that rubbed it out. */
const shapeOf = (pieces: readonly Piece[]) => JSON.stringify(pieces.map((piece) => ("run" in piece ? { run: piece.run } : piece)));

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
  private readonly told = el("p", { class: "st-told" });
  private readonly gave = el("p", { class: "st-gave" });
  private readonly quiet = el("p", { class: "st-quiet-said" });
  private readonly picture = el("div", { class: "st-picture" });
  private readonly name = el("p", { class: "st-name" });
  private readonly applies = el("p", { class: "st-applies", hidden: true });
  /** Under what it gave, where what else can be done with it opens, and the rows it gave are shown. */
  readonly under = el("div", { class: "st-under" });
  /** Opens what can be put in after it, under it, where it opens. */
  readonly add = el("button", { type: "button", class: "st-add", "aria-expanded": "false" });
  readonly more = el("button", { type: "button", class: "st-more", "aria-expanded": "false" }, "⋯");
  /** At its foot, between it and the next step: the button that opens what can be put in after it, and that, once open. */
  readonly after = el("div", { class: "st-after" }, this.add);
  /** The cell each blank's control stands in, kept from one drawing to the next, by the blank's name. */
  private readonly rows = new Map<string, InputRow>();
  /** Each part in brackets as drawn, in the order the sentence says them: standing back while it is not said. */
  private runs: HTMLElement[] = [];
  private shape = "";
  private drawn: string | undefined;
  /** What it applies to as last drawn, and as last said, its line written again only once that changes, so that a ✕ a hand is on stays under it. */
  private applied: StepShown["applies"];
  private appliedSaid = "";

  constructor(
    readonly node: string,
    hands?: CardHands,
  ) {
    // Reachable by the list, not by Tab: a reader taken to a step is put on it, and moves on from there.
    this.element = el("li", { class: "st-step", "data-node": node, tabindex: -1 }, this.number, el("div", { class: "st-body" }, this.name, this.told, this.sentence, this.gave, this.quiet, this.picture, this.applies, this.under), this.more, this.after);
    this.add.addEventListener("click", () => hands?.add(this));
    this.more.addEventListener("click", () => hands?.more(this));
  }

  show(shown: StepShown): void {
    this.number.textContent = String(shown.number);
    const pieces = piecesOf(shown.parts, shown.controls);
    if (shapeOf(pieces) !== this.shape) this.build(pieces);
    const runs = pieces.flatMap((piece) => ("run" in piece ? [piece] : []));
    runs.forEach((run, at) => this.runs[at]?.classList.toggle("st-unsaid", !run.said));
    for (const [blank, row] of this.rows) {
      const control = shown.controls.get(blank);
      // A yes or no says its words beside its box, as its sentence says them where it is yes: pressed, they tick it, a bigger thing to press than the box.
      if (control) row.show(control.editor.kind === "flag" ? { ...control, beside: () => [el("span", { class: "st-flag-words" }, control.options.label)] } : control);
    }
    this.told.textContent = shown.told ?? "";
    this.told.hidden = shown.told === undefined;
    // Its line kept, said or not, as the picture's room is: what a step gave comes when the blueprint has run, and the steps under it are not moved by it.
    this.gave.textContent = shown.gave;
    this.gave.classList.toggle("trouble", shown.trouble);
    this.quiet.textContent = shown.quiet ?? "";
    this.quiet.hidden = shown.quiet === undefined;
    this.element.classList.toggle("st-quiet", shown.quiet !== undefined);
    if (shown.picture !== this.drawn) {
      this.drawn = shown.picture;
      this.picture.innerHTML = shown.picture ?? "";
    }
    this.picture.hidden = shown.picture === undefined;
    this.picture.classList.toggle("st-stale", shown.stale === true);
    this.name.textContent = shown.name ?? "";
    this.name.hidden = !shown.name;
    this.showApplied(shown.applies);
    this.add.textContent = shown.add?.label ?? "";
    this.add.title = shown.add?.about ?? "";
    this.add.hidden = shown.add === undefined;
    this.more.title = shown.more ?? "";
    this.more.setAttribute("aria-label", shown.more ?? "");
    this.more.hidden = shown.more === undefined;
  }

  /** The line of what it applies to: each step that reads what it gives, by name, with a ✕ that takes it off where it can be. */
  private showApplied(applies: StepShown["applies"]): void {
    this.applied = applies;
    const said = JSON.stringify(applies && [applies.said, applies.to.map((each) => [each.name, each.off?.about])]) ?? "";
    this.applies.hidden = applies === undefined;
    if (said === this.appliedSaid) return;
    this.appliedSaid = said;
    this.applies.replaceChildren(
      applies?.said ?? "",
      ...(applies?.to ?? []).map((each, at) => {
        const off = each.off && el("button", { type: "button", class: "st-chip-off", title: each.off.about, "aria-label": each.off.about }, "✕");
        // What it does is the one drawn last: the line is written again only once it says something else.
        off?.addEventListener("click", () => this.applied?.to[at]?.off?.act());
        return el("span", { class: "st-chip" }, el("span", {}, each.name), off);
      }),
    );
  }

  /** The sentence written anew, piece by piece: each blank's cell the one it had, and the keyboard back on the blank it was on. */
  private build(pieces: readonly Piece[]): void {
    const page = this.element.ownerDocument;
    const held = [...this.rows].find(([, row]) => row.element.contains(page.activeElement))?.[0];
    const plain = pieces.flatMap((piece) => ("run" in piece ? piece.run : [piece]));
    // A cell is kept for its blank while it is written the same way: a box to tick stands in a label, which its words are pressed through.
    const cells = new Map(plain.flatMap((piece) => ("blank" in piece ? [[piece.blank, piece.flag ? "LABEL" : "SPAN"] as const] : [])));
    for (const [blank, row] of this.rows)
      if (cells.get(blank) !== row.element.tagName) {
        row.clear();
        this.rows.delete(blank);
      }
    const drawn = (piece: Plain) => {
      if ("words" in piece) return piece.words;
      const row = this.rows.get(piece.blank) ?? new InputRow(el(piece.flag ? "label" : "span", { class: "st-blank", "data-blank": piece.blank }));
      this.rows.set(piece.blank, row);
      return row.element;
    };
    this.runs = [];
    this.sentence.replaceChildren(
      ...pieces.map((piece) => {
        if (!("run" in piece)) return drawn(piece);
        const run = el("span", { class: "st-run" }, ...piece.run.map(drawn));
        this.runs.push(run);
        return run;
      }),
    );
    this.shape = shapeOf(pieces);
    if (held !== undefined) this.rows.get(held)?.element.querySelector<HTMLElement>("select, input, textarea, button")?.focus({ preventScroll: true });
  }
}
