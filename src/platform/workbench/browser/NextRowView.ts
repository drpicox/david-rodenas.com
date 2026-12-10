import { el } from "../../browser/el";
import { workbenchSaid } from "../workbenchSaid";

/**
 * What could come after the one node chosen, a click away, in a row under
 * the canvas, where it covers nothing on it. The row stays when there is
 * nothing to offer, saying so, so the canvas above it keeps its size.
 */
export class NextRowView {
  readonly element = el("div", { class: "wb-next", role: "toolbar", "aria-label": "What could come next" });
  private shown: string | null = null;

  /** @param take told which offer was taken, and after which node */
  constructor(private readonly take: (chosen: string, label: string) => void) {}

  /** The offers after the node chosen, each by its label and the kind of node it adds; built again only when they change, so a button is never pulled from under a hand. */
  show(chosen: { readonly id: string; readonly title: string } | null, offered: readonly { readonly label: string; readonly kind: string }[]): void {
    const rest = chosen ? workbenchSaid.next.nothingAfter(chosen.title) : workbenchSaid.next.rest;
    const now = JSON.stringify([chosen, rest, offered]);
    if (now === this.shown) return;
    this.shown = now;
    this.element.replaceChildren(
      el("span", { class: "wb-next-said" }, workbenchSaid.next.said),
      ...(!chosen || offered.length === 0
        ? [el("span", { class: "wb-next-rest" }, rest)]
        : offered.map(({ label, kind }) => {
            const button = el("button", { type: "button", title: workbenchSaid.next.take(kind) }, label);
            button.addEventListener("click", () => this.take(chosen.id, label));
            return button;
          })),
    );
  }
}
