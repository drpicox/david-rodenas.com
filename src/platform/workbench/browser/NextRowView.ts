import { el } from "../../browser/el";
import { type WorkbenchSaid, workbenchSaid } from "../said/workbenchSaid";

/** What is asked of the node chosen alone from the row under the canvas. */
export interface ChosenHands {
  /** Its name written where its title stands. */
  rename(chosen: string): void;
  /** Taken out, as Delete takes what is chosen out. */
  takeOut(chosen: string): void;
}

/**
 * The row under the canvas, about the one node chosen: Rename and Take
 * out, for a hand that has no Delete key and cannot double-click a title,
 * since two taps there come nearer; then what could come after it, a click
 * away. Under the canvas none of them covers anything on it, nor is reached
 * by a finger meaning something there: a Take out over the node chosen,
 * and ✎'s reach, rising over its top, were found taking it out and renaming
 * it at a tap on the node above. The row stays when there is nothing to
 * offer, saying so, or that it is coming, where the node's data is on its
 * way, so the canvas above it keeps its size.
 */
export class NextRowView {
  readonly element: HTMLElement;
  private readonly offers = el("div", { class: "wb-next", role: "toolbar", "aria-label": "What could come next" });
  /** Rename and Take out, each with what it is named, by the title of the node chosen, to whoever hears it. */
  private readonly own: readonly { readonly button: HTMLButtonElement; readonly label: (title: string) => string }[];
  private shown: string | null = null;
  /** The node Rename and Take out are offered for, while they are. */
  private chosen: string | null = null;

  /** @param take told which offer was taken, and after which node */
  constructor(
    private readonly take: (chosen: string, label: string) => void,
    private readonly phrases: WorkbenchSaid = workbenchSaid,
    hands: ChosenHands = { rename: () => {}, takeOut: () => {} },
  ) {
    const { nodes } = phrases;
    const button = (name: string, said: string, title: string, asked: (chosen: string) => void) => {
      const made = el("button", { type: "button", class: name, title, hidden: true }, said);
      made.addEventListener("click", () => {
        if (this.chosen !== null) asked(this.chosen);
      });
      return made;
    };
    this.own = [
      { button: button("wb-rename-it", nodes.renameIt, nodes.renameItTitle, (chosen) => hands.rename(chosen)), label: nodes.renameItLabel },
      { button: button("wb-take-out", nodes.takeOut, nodes.takeOutTitle, (chosen) => hands.takeOut(chosen)), label: nodes.takeOutLabel },
    ];
    // First, at the row's left, where a finger reaching for + − Fit, over the canvas's right foot, never meets them.
    this.element = el("div", { class: "wb-under-canvas" }, ...this.own.map(({ button }) => button), this.offers);
  }

  /**
   * The offers after the node chosen, each by its label and the kind of node it adds; built again only when they change, so a button is never pulled from under a hand.
   * @param chosen the node chosen, by its title, and, where what could come after it is still to come, the title of the node whose data is on its way: itself, or one before it
   * @param worked whether the canvas is worked on here, where the node chosen is offered to be renamed and taken out: not under fingers in the page, which scroll it
   */
  show(chosen: { readonly id: string; readonly title: string; readonly coming?: string } | null, offered: readonly { readonly label: string; readonly kind: string }[], worked = false): void {
    this.chosen = chosen && worked ? chosen.id : null;
    for (const { button, label } of this.own) {
      button.hidden = this.chosen === null;
      if (chosen) button.setAttribute("aria-label", label(chosen.title));
    }
    const { next } = this.phrases;
    const rest = chosen ? (chosen.coming === undefined ? next.nothingAfter(chosen.title) : next.coming(chosen.coming)) : next.rest;
    const now = JSON.stringify([chosen, rest, offered]);
    if (now === this.shown) return;
    this.shown = now;
    this.offers.replaceChildren(
      el("span", { class: "wb-next-said" }, next.said),
      ...(!chosen || offered.length === 0
        ? [el("span", { class: "wb-next-rest" }, rest)]
        : offered.map(({ label, kind }) => {
            const button = el("button", { type: "button", title: next.take(kind) }, label);
            button.addEventListener("click", () => this.take(chosen.id, label));
            return button;
          })),
    );
  }
}
