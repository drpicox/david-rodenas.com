import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import type { Dial } from "../../blueprint/dialsOf";
import type { Literal } from "../../blueprint/NodeKind";
import { tag } from "../../blueprint/tag";
import type { Card } from "../cardsOf";
import { type WorkbenchSaid, workbenchSaid } from "../workbenchSaid";
import { InputRow } from "./InputRow";
import { morphInto } from "./morphInto";

/** What the board asks of whoever holds the blueprint. */
export interface BoardHands {
  turn(node: string, value: Literal, done: boolean): void;
  /** Bring a node into view on the canvas, and choose it. */
  find(node: string): void;
  /** Light, on the canvas, the node a dial or a picture of the board comes from; none, to light none. */
  point(node: string | null): void;
  /** A dial given a name of its own, written on the board. */
  rename(node: string, title: string): void;
}

/**
 * The board by the canvas: the dials, to turn without touching the
 * wiring, and every picture the blueprint paints, under its node's title —
 * a button that finds the node — drawn again in place as the blueprint
 * changes, so a bar that grows is seen growing.
 */
export class BoardView {
  readonly element: HTMLElement;
  private readonly dials = el("div", { class: "wb-dials" });
  private readonly cards = el("div", { class: "wb-cards" });
  private readonly empty: HTMLElement;
  /** Each dial, by the node it is: its name, the pen that renames it, and the row it is turned in. */
  private readonly controls = new Map<string, { element: HTMLElement; name: HTMLElement; rename: HTMLElement; input: InputRow }>();

  /**
   * @param phrases the words it says: the canvas's, or those the bench is told
   * @param pictures the kinds an empty board says to paint with, as the bench's kit calls them
   */
  constructor(
    private readonly hands: BoardHands,
    private readonly phrases: WorkbenchSaid = workbenchSaid,
    pictures: readonly string[] = ["Bars", "Lines", "Scatter"],
  ) {
    this.empty = el("p", { class: "wb-empty" }, phrases.board.empty(pictures));
    this.element = el("aside", { class: "wb-board", "aria-label": phrases.board.label }, this.dials, this.cards, this.empty);
    this.cards.addEventListener("click", (event) => {
      const button = (event.target as Element | null)?.closest<HTMLElement>("button[data-node]");
      if (button?.dataset["node"]) this.hands.find(button.dataset["node"]);
    });
    // Pointing at a dial or a picture lights the node it comes from: which is which, on the board and on the canvas.
    this.element.addEventListener("pointerover", (event) => {
      const from = (event.target as Element | null)?.closest<HTMLElement>(".wb-dial[data-node], [data-key^='card:']");
      this.hands.point(from ? (from.dataset["node"] ?? from.dataset["key"]?.slice("card:".length) ?? null) : null);
    });
    this.element.addEventListener("pointerleave", () => this.hands.point(null));
  }

  /** The board the build wrote, until the blueprint has run here and the board can be drawn from it. */
  showStill(html: string): void {
    this.cards.innerHTML = html;
    this.empty.hidden = true;
  }

  show(dials: readonly Dial[], cards: readonly Card[]): void {
    this.showDials(dials);
    const html = cards
      .map(
        (card) =>
          tag(
            "figure",
            { class: `bp-card${card.painting ? "" : card.waiting ? " waiting" : " unpainted"}`, "data-key": `card:${card.node}` },
            tag("figcaption", {}, tag("button", { type: "button", class: "wb-find", "data-node": card.node, title: "Find it in the blueprint" }, card.title)),
            card.painting ? tag("div", { class: "bp-painting" }, { html: card.painting.html }) : tag("p", { class: "bp-problem" }, card.problem ?? (card.missing ? this.phrases.board.lacks(card.missing) : card.waiting ? "Fetching its data…" : "")),
            card.painting?.caption ? tag("p", { class: "bp-caption" }, card.painting.caption) : null,
            (card.painting?.credits ?? []).length > 0 ? tag("p", { class: "bp-credits" }, `Source: ${(card.painting?.credits ?? []).join(" ")}`) : null,
          ).html,
      )
      .join("");
    morphInto(this.cards, html);
    this.empty.hidden = cards.length > 0 || dials.length > 0;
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
        kept = { element: el("div", { class: "wb-dial", "data-node": dial.node }, el("span", { class: "wb-dial-head" }, name, rename), input.element), name, rename, input };
        this.controls.set(dial.node, kept);
      }
      // A name being written where it stands is the hand's until it lets go.
      if (kept.name.getAttribute("contenteditable") !== "true") kept.name.textContent = dial.label;
      kept.rename.setAttribute("aria-label", `Rename ${dial.label}`);
      kept.input.show({ editor: dial.editor, value: dial.value, options: { style: "dial", label: dial.label, changed: (value, done) => value !== undefined && this.hands.turn(dial.node, value, done) } });
      if (this.dials.children[at] !== kept.element) this.dials.insertBefore(kept.element, this.dials.children[at] ?? null);
    });
  }
}
