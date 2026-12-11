import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import type { Dial } from "../../blueprint/run/dialsOf";
import type { Literal } from "../../blueprint/NodeKind";
import { type Markup, tag } from "../../blueprint/tag";
import type { Card } from "../cardsOf";
import { footSaid } from "../said/footSaid";
import type { RunReport } from "../said/runReportOf";
import { type WorkbenchSaid, workbenchSaid } from "../said/workbenchSaid";
import { InputRow } from "./InputRow";
import { morphInto } from "./morphInto";

/** How many lines under a dial have been made, so that each is named apart from every other on the page, for its control to be described by. */
let made = 0;

/**
 * The picture a number on the board stands for, where what was pressed or
 * pointed at is that number: a press on it asks how it is worked out, as
 * the button under it does, which Anna and Marta expected of it, and found
 * did nothing. Nothing for anything else of a card: a chart keeps its own.
 */
function howOfNumber(target: EventTarget | null): string | undefined {
  const number = target instanceof Element ? target.closest(".bp-readout") : null;
  return number?.closest<HTMLElement>("[data-key^='card:']")?.dataset["key"]?.slice("card:".length);
}

/**
 * Whether a click on a number ends its figures being chosen, to be copied,
 * as anywhere on a page: by a drag across them, which leaves some of them
 * chosen, or by a double-click, whose second click it is. A press asks how
 * the number is worked out; a choice asks nothing, nor takes the page from
 * under the hand. The first click of a double-click asks, as a link's does.
 */
function choosingFigures(event: MouseEvent): boolean {
  const number = event.target instanceof Element ? event.target.closest(".bp-readout") : null;
  const chosen = number?.ownerDocument.getSelection();
  // Intersecting, not containing it: figures chosen within it do not contain the number, even in part, as a range counts it.
  return event.detail > 1 || (number !== null && !!chosen && !chosen.isCollapsed && chosen.rangeCount > 0 && chosen.getRangeAt(0).intersectsNode(number));
}

/** What the board asks of whoever holds the blueprint. */
export interface BoardHands {
  turn(node: string, value: Literal, done: boolean): void;
  /** Bring a node into view on the canvas, and choose it: the step that holds back the picture its way is under. */
  find(node: string, picture?: string): void;
  /** How a picture is worked out, asked under it: the node that works it out chosen and brought into view, and what the picture stands on lit. */
  trace(picture: string): void;
  /**
   * Light, on the canvas, the node a dial or a picture of the board comes
   * from, or the step that holds a picture back, told apart by the picture
   * it `holds` back, which does not come from it; none, to light none.
   */
  point(node: string | null, holds?: string): void;
  /** Light, on the canvas, while the way to how a picture is worked out is pointed at, what pressing it would choose: the node that works the picture out, which the board does not know. */
  pointHow(picture: string): void;
  /** A dial given a name of its own, written on the board. */
  rename(node: string, title: string): void;
  /** The last edit taken back, from under the dials, as the bench's Undo takes it back. */
  undo(): void;
  /** What Undo took back done again, from under the dials. */
  redo(): void;
}

/**
 * The board by the canvas: the dials, to turn without touching the
 * wiring, and every picture the blueprint paints, under its node's title,
 * drawn again in place as the blueprint changes, so a bar that grows is
 * seen growing, and over a button that asks how it is worked out. A picture
 * the blueprint cannot paint anew keeps the last one there was, greyed,
 * under why, so that the board does not blink out while a file comes or a
 * step before it cannot run.
 */
export class BoardView {
  readonly element: HTMLElement;
  private readonly dials = el("div", { class: "wb-dials" });
  /**
   * Where a dial would be, what a bench stands there: the reader's own table,
   * which is what they change. Before the dials, as the data comes before
   * what is turned on it, so that what the last edit did stands right under
   * the dial turned; and on the board only while it holds something, so that
   * a board with nothing stood on it is the board every bench draws.
   */
  private readonly stood = el("div", { class: "wb-stood" });
  private readonly cards = el("div", { class: "wb-cards" });
  private readonly empty: HTMLElement;
  /** Under the dials, what the last edit did: what was done, then, heard as it changes, what it changed; and the button that takes it back, or does again what Undo took. */
  private readonly report: HTMLElement;
  private readonly done = el("span", { class: "wb-report-done" });
  private readonly between = document.createTextNode("");
  private readonly answers = el("span", { class: "wb-report-answers", "aria-live": "polite" });
  private readonly back: HTMLButtonElement;
  private backing: RunReport["back"] = "undo";
  /** Whether the bench has the whole window, where the board is a glimpse under the canvas and what an edit did, said under the dials, stands below the window. */
  private whole = false;
  /** What was done, as the line under the dials says it, by an edit a hand made at the board and let go of: brought into view on the whole window, then and as what it changed comes to be said, until the line is of another edit. */
  private ours: string | null = null;
  /** Each dial, by the node it is: its name, the pen that renames it, the row it is turned in, and what the value chosen is. */
  private readonly controls = new Map<string, { element: HTMLElement; name: HTMLElement; rename: HTMLElement; input: InputRow; about: HTMLElement }>();

  /**
   * @param phrases the words it says: the canvas's, or those the bench is told
   * @param pictures the kinds an empty board says to paint with, as the bench's kit calls them
   * @param unfolds whether the way to how a picture is made unfolds it under the picture asked, in a place the bench fills (`unfoldedIn`), rather than taking the reader elsewhere: the button then says whether it is open
   */
  constructor(
    private readonly hands: BoardHands,
    private readonly phrases: WorkbenchSaid = workbenchSaid,
    pictures: readonly string[] = ["Bars", "Lines", "Scatter"],
    private readonly unfolds = false,
  ) {
    this.empty = el("p", { class: "wb-empty" }, phrases.board.empty(pictures));
    this.back = el("button", { type: "button", class: "wb-report-back", hidden: true }, phrases.report.undo);
    this.back.addEventListener("click", () => {
      if (this.backing === "undo") this.hands.undo();
      else this.hands.redo();
      this.letGo();
    });
    this.report = el("div", { class: "wb-report" }, el("p", {}, this.done, this.between, this.answers), this.back);
    this.element = el("aside", { class: "wb-board", "aria-label": phrases.board.label }, this.dials, this.report, this.cards, this.empty);
    this.cards.addEventListener("click", (event) => {
      const button = (event.target as Element | null)?.closest<HTMLElement>("button[data-trace], button[data-node]");
      const number = choosingFigures(event) ? undefined : howOfNumber(event.target);
      if (button?.dataset["trace"]) this.hands.trace(button.dataset["trace"]);
      else if (button?.dataset["node"]) this.hands.find(button.dataset["node"], button.closest<HTMLElement>("[data-key^='card:']")?.dataset["key"]?.slice("card:".length));
      else if (number) this.hands.trace(number);
    });
    // Pointing at a dial or a picture lights the node it comes from, at the way to the step that holds a picture back, that step, and at the way to
    // how a picture is worked out, or at a number, which is a way to it too, what it would choose: which is which, on the board and on the canvas.
    this.element.addEventListener("pointerover", (event) => {
      // What a bench put under a picture is the bench's, as its steps are: a hand among them points at nothing of the board, though they stand in the picture.
      if ((event.target as Element | null)?.closest(".wb-unfolded")) return this.hands.point(null);
      const how = (event.target as Element | null)?.closest<HTMLElement>(".wb-how[data-trace]")?.dataset["trace"] ?? howOfNumber(event.target);
      if (how) return this.hands.pointHow(how);
      const from = (event.target as Element | null)?.closest<HTMLElement>(".wb-dial[data-node], .bp-problem [data-node], [data-key^='card:']");
      const picture = from?.closest<HTMLElement>("[data-key^='card:']")?.dataset["key"]?.slice("card:".length);
      const node = from?.dataset["node"] ?? picture ?? null;
      this.hands.point(node, node !== picture ? picture : undefined);
    });
    this.element.addEventListener("pointerleave", () => this.hands.point(null));
  }

  /** The board the build wrote, until the blueprint has run here and the board can be drawn from it. */
  showStill(html: string): void {
    this.cards.innerHTML = html;
    this.empty.hidden = true;
  }

  /**
   * @param traced the picture the bench says a reader asked how it is worked out, while it does
   * @param report what the last edit did, until the next one; nothing, before the first
   */
  show(dials: readonly Dial[], cards: readonly Card[], traced: string | null = null, report: RunReport | null = null): void {
    this.showDials(dials);
    const news = this.showReport(report);
    morphInto(this.cards, cards.map((card) => this.cardOf(card, card.node === traced, report).html).join(""));
    this.showEmpty();
    if (news) this.bring();
  }

  /** Given the whole window, or given it back, as the bench says. */
  onTheWholeWindow(open: boolean): void {
    this.whole = open;
  }

  /**
   * A hand let go of what it did at the board: a dial it turned, or the
   * button under them. Not before, while it still drags a slider, which the
   * line brought into view would move from under it.
   */
  private letGo(): void {
    this.ours = this.done.textContent;
    this.bring();
  }

  /** The line under the dials brought into view, on the whole window, while it says what a hand did at the board; whatever holds it moved no more than it has to, and never the page: in the page the line stands right under the dial. */
  private bring(): void {
    if (this.whole && this.ours !== null) this.report.scrollIntoView?.({ block: "nearest" });
  }

  /**
   * What the last edit did, written over what was said of the one before,
   * in the same places, so that the button keeps the keyboard as Undo turns
   * it into Redo; and what it changed written only when that changes, since
   * words written again into a place that is heard are heard again.
   */
  private showReport(report: RunReport | null): boolean {
    const done = report?.done ?? "";
    const answers = report?.answers ?? "";
    const news = this.done.textContent !== done || this.answers.textContent !== answers;
    if (done !== this.ours) this.ours = null;
    this.done.textContent = done;
    this.between.textContent = this.done.textContent && answers ? " " : "";
    if (this.answers.textContent !== answers) this.answers.textContent = answers;
    this.report.classList.toggle("told", report !== null);
    this.back.hidden = report === null;
    if (!report) return news;
    this.backing = report.back;
    this.back.textContent = report.back === "undo" ? this.phrases.report.undo : this.phrases.report.redo;
    this.back.title = report.back === "undo" ? this.phrases.bench.undo(report.edit) : this.phrases.bench.redo(report.edit);
    return news;
  }

  /** A picture brought whole into view, whatever holds the board moved no more than it has to: one a reader is to see at once, which may stand under a canvas a window tall. */
  reveal(node: string): void {
    this.cardFor(node)?.scrollIntoView?.({ block: "nearest" });
  }

  /** The place under a picture unfolded, which the bench fills and the board leaves as it is: none, under one not unfolded. */
  unfoldedIn(node: string): HTMLElement | null {
    return this.cardFor(node)?.querySelector<HTMLElement>(":scope > .wb-unfolded") ?? null;
  }

  /** What a bench stands on the board where a dial would, in place of what it stood there; the same, left where it stands, the keyboard with it. */
  stand(parts: readonly HTMLElement[]): void {
    const same = parts.length === this.stood.children.length && parts.every((part, at) => this.stood.children[at] === part);
    if (!same) this.stood.replaceChildren(...parts);
    if (parts.length === 0) this.stood.remove();
    else if (this.stood.parentElement !== this.element) this.element.prepend(this.stood);
    this.showEmpty();
  }

  /** What an empty board says to do, said while there is nothing on it: no dial, nothing stood where one would be, no picture. */
  private showEmpty(): void {
    this.empty.hidden = this.cards.children.length > 0 || this.dials.children.length > 0 || this.stood.children.length > 0;
  }

  private cardFor(node: string): HTMLElement | undefined {
    return [...this.cards.children].find((card): card is HTMLElement => card instanceof HTMLElement && card.dataset["key"] === `card:${node}`);
  }

  /**
   * A picture, or why there is none, over the last one there was where there
   * was one, and under it, whatever it says, the way to the node that works
   * it out: worded, where the title, which found the node, was pressed only
   * by whoever had read that it could be, and took them to the number, one
   * wire short of the trend that works it out. Its parts stand in one order
   * whatever it says, why first and empty where there is no why, so that a
   * picture drawn again is changed where it stands, never made anew: bars
   * greyed grow back into colour. A note is its words, under the title a
   * reader gave it, if any, with no way to how it is worked out: nothing
   * works out a note. One the last edit changed is marked, until the next
   * edit, and a figure it changed says under it what it was.
   */
  private cardOf(card: Card, traced: boolean, report: RunReport | null): Markup {
    const shown = card.painting ?? card.was;
    const stands = card.painting ? "" : card.waiting ? " waiting" : " unpainted";
    const what = card.note ? " note" : "";
    const was = report?.was.get(card.node);
    return tag(
      "figure",
      { class: `bp-card${what}${stands}${card.painting === undefined && card.was ? " stale" : ""}${traced ? " traced" : ""}${report?.changed.has(card.node) ? " changed" : ""}`, "data-key": `card:${card.node}` },
      card.note && !card.title ? null : tag("figcaption", {}, card.title),
      tag("p", { class: "bp-problem" }, this.whyOf(card)),
      shown && !card.note ? tag("div", { class: "bp-painting" }, { html: shown.html }) : null,
      was === undefined ? null : tag("p", { class: "bp-was" }, this.phrases.report.was(was)),
      shown?.words ? tag("p", { class: "bp-words" }, shown.words) : null,
      shown?.caption ? tag("p", { class: "bp-caption" }, shown.caption) : null,
      card.leftOut ? tag("p", { class: "bp-left-out" }, card.leftOut) : null,
      (shown?.credits ?? []).length > 0 ? tag("p", { class: "bp-credits" }, `Source: ${(shown?.credits ?? []).join(" ")}`) : null,
      // Keyed, so that a picture that comes or goes before it never takes the button a hand, or the keyboard, is on.
      card.note ? null : tag("button", { type: "button", class: "wb-how", "data-key": "how", "data-trace": card.node, "aria-label": this.phrases.board.howOf(card.title), "aria-expanded": this.unfolds ? String(traced) : undefined }, this.phrases.board.how),
      // What it is made of, unfolded under it, is the bench's to draw: drawn again, the board leaves it as it is.
      this.unfolds && traced && !card.note ? tag("div", { class: "wb-unfolded", "data-key": "unfolded", "data-own": true }) : null,
    );
  }

  /** Why a picture is not this run's, in the bench's words, or, where it is and was drawn with no rows, why it shows nothing, with a way to the step that left it none: nothing, where it shows something, or where the blueprint has not run yet. */
  private whyOf(card: Card): (Markup | string)[] {
    if (card.painting && card.emptied) {
      const { node, title, handed, written } = card.emptied;
      return [this.phrases.board.noRows(title, handed, written), " ", tag("button", { type: "button", class: "wb-held", "data-node": node }, this.phrases.board.find(title))];
    }
    if (card.painting) return [];
    if (card.problem !== undefined) return [card.problem];
    if (card.waiting) return [this.phrases.board.fetching];
    if (!card.held) return [];
    const { node, title, kind, result } = card.held;
    return [this.phrases.board.heldBack(title, footSaid(result, kind, this.phrases).said), " ", tag("button", { type: "button", class: "wb-held", "data-node": node }, this.phrases.board.find(title))];
  }

  /** A dial's name made writable where it stands: Enter, or leaving it, names the dial; Escape leaves it as it was. No longer writable, it cannot keep the keyboard, which goes back to the pen. */
  private renaming(node: string, name: HTMLElement): void {
    const before = name.textContent ?? "";
    const back = keyboardBack(name.ownerDocument);
    name.setAttribute("contenteditable", "true");
    name.focus();
    name.ownerDocument.getSelection()?.selectAllChildren(name);
    const done = (keep: boolean) => {
      name.removeEventListener("blur", blurred);
      name.removeEventListener("keydown", key);
      back(name);
      name.removeAttribute("contenteditable");
      const written = (name.textContent ?? "").trim();
      if (keep && written !== "" && written !== before) this.hands.rename(node, written);
      else name.textContent = before;
    };
    const blurred = () => done(true);
    const key = (event: KeyboardEvent) => {
      event.stopPropagation();
      if (event.key === "Enter") {
        event.preventDefault();
        done(true);
      } else if (event.key === "Escape") done(false);
    };
    name.addEventListener("blur", blurred);
    name.addEventListener("keydown", key);
  }

  /** A control for each dial, under its name, built again only when how it is turned changed: a field a hand types in, never under it (`InputRow`). */
  private showDials(dials: readonly Dial[]): void {
    const wanted = new Set(dials.map((dial) => dial.node));
    for (const [node, kept] of this.controls)
      if (!wanted.has(node)) {
        kept.element.remove();
        this.controls.delete(node);
      }
    dials.forEach((dial, at) => {
      let kept = this.controls.get(dial.node);
      if (!kept) {
        const name = el("span", { class: "wb-dial-name" });
        const rename = el("button", { type: "button", class: "wb-rename", title: this.phrases.board.renameDial }, "✎");
        rename.addEventListener("click", (event) => {
          event.preventDefault();
          this.renaming(dial.node, name);
        });
        // The control stands in the dial as if it were one of its own children: the cell is the row's, and lays nothing out.
        const input = new InputRow(el("span", { class: "wb-dial-control" }));
        made += 1;
        const about = el("p", { class: "wb-dial-about", id: `wb-dial-about-${made}` });
        kept = { element: el("div", { class: "wb-dial", "data-node": dial.node }, el("span", { class: "wb-dial-head" }, name, rename), input.element, about), name, rename, input, about };
        this.controls.set(dial.node, kept);
      }
      kept.about.textContent = dial.about ?? "";
      kept.about.hidden = dial.about === undefined;
      // A name being written where it stands is the hand's until it lets go.
      if (kept.name.getAttribute("contenteditable") !== "true") kept.name.textContent = dial.label;
      kept.rename.setAttribute("aria-label", `Rename ${dial.label}`);
      const changed = (value: Literal | undefined, done: boolean) => {
        if (value === undefined) return;
        this.hands.turn(dial.node, value, done);
        if (done) this.letGo();
      };
      kept.input.show({ editor: dial.editor, value: dial.value, options: { style: "dial", label: dial.label, changed } });
      // What the value chosen is is heard with the control, by whoever cannot see it stand under it.
      for (const field of kept.input.element.querySelectorAll("select, input, textarea"))
        if (dial.about === undefined) field.removeAttribute("aria-describedby");
        else field.setAttribute("aria-describedby", kept.about.id);
      if (this.dials.children[at] !== kept.element) this.dials.insertBefore(kept.element, this.dials.children[at] ?? null);
    });
  }
}
