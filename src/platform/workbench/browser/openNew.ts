import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import { dismissible } from "./dismissible";

/** Where the data of a blueprint can come from, as a reader is told of it: a kind of source, by its name and what it is, and the shelf it is kept on. */
export interface Source {
  readonly kind: string;
  readonly title: string;
  readonly summary: string;
  readonly shelf: string;
}

/**
 * Where the data of a new blueprint of the reader's own comes from, asked in
 * words before it begins: each source by its name and what it is, under the
 * shelf it is kept on, in the order the kit keeps them. The one chosen is
 * handed over, and the panel closes, giving the keyboard back to where it
 * was. Its ✕ closes it choosing none, and so does Escape pressed in it,
 * which nothing under it hears, as every panel over a bench closes, a press
 * anywhere else, and an Escape nothing else answered (`dismissible`); closed,
 * whichever way, it says so. Returns how to close it without choosing.
 */
export function openNew(host: HTMLElement, sources: readonly Source[], take: (kind: string) => void, closed: () => void = () => {}): () => void {
  const close = el("button", { type: "button", class: "wb-help-close", "aria-label": "Close" }, "✕");
  const shelves = [...new Set(sources.map((source) => source.shelf))].flatMap((shelf) => [
    el("p", { class: "wb-shelf" }, shelf),
    el("ul", {}, ...sources.filter((source) => source.shelf === shelf).map((source) => el("li", {}, chosen(source)))),
  ]);
  const panel = el(
    "div",
    { class: "wb-examples wb-new", role: "dialog", "aria-label": "Where does the data come from?" },
    close,
    el("p", {}, "Where does the data come from? A blueprint of your own begins with it, and a picture of it: this browser keeps it, and Examples lists it among yours."),
    ...shelves,
  );
  const back = keyboardBack(host.ownerDocument);
  let shown = true;
  const shut = () => {
    if (!shown) return;
    shown = false;
    stop();
    back(panel);
    panel.remove();
    closed();
  };
  const stop = dismissible(panel, shut);
  close.addEventListener("click", shut);
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    event.preventDefault();
    shut();
  });
  function chosen(source: Source): HTMLElement {
    const button = el("button", { type: "button" }, el("strong", {}, source.title), el("span", {}, source.summary));
    button.addEventListener("click", () => {
      shut();
      take(source.kind);
    });
    return button;
  }
  host.append(panel);
  panel.querySelector<HTMLButtonElement>("li button")?.focus();
  return shut;
}
