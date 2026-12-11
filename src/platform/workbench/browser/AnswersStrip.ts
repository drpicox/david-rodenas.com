import { el } from "../../browser/el";
import type { Card } from "../cardsOf";
import { type WorkbenchSaid, workbenchSaid } from "../said/workbenchSaid";

/**
 * The figures of the board in one line, stuck to the top of the window
 * while the board is out of view: on a phone, where the board stands over
 * what works it out, what a reader changes further down is a screen and more
 * below the figure it moves, and they would scroll back to see it move. Each
 * figure as its picture says it, under its title, and what it was where the
 * last edit changed it, as the board says it. Shown only while there is a
 * figure, and only while the board is out of view; a copy of what the board
 * says, so it is left out of what is read aloud, which reads the board. It
 * takes no room of its own where it stands, its line drawn over what scrolls
 * under it, so that nothing a reader is reading moves as it comes and goes,
 * whether or not their browser keeps what is read in place as the page above
 * it grows.
 */
export class AnswersStrip {
  readonly element = el("div", { class: "wb-strip", "aria-hidden": "true" });
  private readonly line = el("div", { class: "wb-strip-line" });
  private readonly watched: IntersectionObserver | undefined;
  /** Whether the board is out of view: until a browser says where it is, it is taken to be in view, and the strip stays away. */
  private away = false;
  private figures = 0;

  /** @param board what it stands in for while that is out of view */
  constructor(
    board: HTMLElement,
    private readonly phrases: WorkbenchSaid = workbenchSaid,
  ) {
    this.element.hidden = true;
    this.element.append(this.line);
    this.watched =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver((entries) => {
            for (const entry of entries) this.away = !entry.isIntersecting;
            this.place();
          })
        : undefined;
    this.watched?.observe(board);
  }

  /** The board's figures as the last run left them, and what each the last edit changed showed before it, by its node. */
  show(cards: readonly Card[], was: ReadonlyMap<string, string> = new Map()): void {
    const figures = cards.flatMap((card) => (card.painting?.figure ? [{ node: card.node, title: card.title, figure: card.painting.figure }] : []));
    this.line.replaceChildren(
      ...figures.map(({ node, title, figure }) => {
        const before = was.get(node);
        return el(
          "span",
          { class: "wb-strip-figure", "data-node": node },
          el("span", { class: "wb-strip-title" }, title),
          " ",
          el("strong", {}, figure.unit ? `${figure.said} ${figure.unit}` : figure.said),
          before === undefined ? null : el("span", { class: "wb-strip-was" }, ` ${this.phrases.report.was(before)}`),
        );
      }),
    );
    this.figures = figures.length;
    this.place();
  }

  /** Watched no more: the bench is gone. */
  stop(): void {
    this.watched?.disconnect();
  }

  private place(): void {
    this.element.hidden = !this.away || this.figures === 0;
  }
}
