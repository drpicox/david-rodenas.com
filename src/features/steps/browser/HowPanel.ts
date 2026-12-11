import { el } from "../../../platform/browser/el";

/** What the steps unfolded under an answer say of themselves, in the words a reader is told. */
export interface HowSaid {
  /** What the steps are, to whoever hears them read: the steps that make the answer, by its title. */
  readonly label: string;
  /** Over them: how many steps make the answer, and which works it out. */
  readonly head: string;
  /** The steps folded in the middle of a long chain, at a press shown: how many, and from which number to which. */
  readonly folded: (count: number, from: number, to: number) => { readonly label: string; readonly about: string };
  /** At their foot, where whoever put the bench on the page offers it: the canvas, put in the bench's place, its words and its title. */
  readonly instead?: { readonly label: string; readonly about: string };
}

/** One link of the chain as it is drawn: a step's card, or the steps folded in the middle, by how many and the number of the first. */
export type HowLink = HTMLElement | { readonly folded: number; readonly from: number };

/** What the steps unfolded under an answer ask of the bench. */
export interface HowHands {
  /** The steps folded in the middle shown. */
  unfold(): void;
  /** The canvas put in the bench's place, on the blueprint as it now is. */
  instead(): void;
}

/**
 * The steps that make one answer of the board, unfolded under it, in the
 * order its data flows: each the card a bench of steps draws, handed here
 * (`StepCards`), in a numbered list; the middle of a long chain folded, a
 * press away; and at their foot, where the bench offers it, the way to
 * work on them as the canvas draws them. What it says over them is the
 * bench's to say: how many steps make the answer, and which works it out.
 */
export class HowPanel {
  readonly element: HTMLElement;
  private readonly head = el("p", { class: "an-how-head" });
  private readonly list = el("ol", { class: "st-list an-steps" });
  private readonly fold = el("button", { type: "button", class: "an-fold" });
  /** The folded middle, where it stands among the steps. */
  private readonly folded = el("li", { class: "an-folded" }, this.fold);
  private readonly foot = el("p", { class: "an-how-foot" });

  constructor(
    private readonly said: Pick<HowSaid, "folded" | "instead">,
    hands: HowHands,
  ) {
    this.fold.addEventListener("click", () => hands.unfold());
    const { instead } = said;
    if (instead) {
      const these = el("button", { type: "button", class: "an-these", title: instead.about }, instead.label);
      these.addEventListener("click", () => hands.instead());
      this.foot.append(these);
    }
    this.foot.hidden = !instead;
    this.element = el("div", { class: "an-how" }, this.head, this.list, this.foot);
  }

  /** The steps drawn again in place: moved only where the order changed, since a step moved would lose the keyboard a hand has in it. */
  show(said: Pick<HowSaid, "label" | "head">, links: readonly HowLink[]): void {
    this.list.setAttribute("aria-label", said.label);
    this.head.textContent = said.head;
    const drawn = links.map((link) => {
      if (link instanceof HTMLElement) return link;
      const { label, about } = this.said.folded(link.folded, link.from, link.from + link.folded - 1);
      this.fold.textContent = label;
      this.fold.title = about;
      return this.folded;
    });
    if (drawn.length !== this.list.children.length || drawn.some((element, at) => this.list.children[at] !== element)) this.list.replaceChildren(...drawn);
  }
}
