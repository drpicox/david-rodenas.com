import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import type { Example } from "../../blueprint/examplesOf";

/**
 * The page's blueprints, each by its title and the start of what it is
 * about, the one open marked, and ● after the title of each the reader
 * changed, which the bench knows: so that a version of their own, kept in
 * their browser from another day, is not taken for the page's. The one
 * chosen is handed over, and the panel closes, giving the keyboard back to
 * where it was. Its ✕ closes it choosing none, and so does Escape pressed in
 * it, which nothing under it hears, as every panel over a bench closes;
 * closed, whichever way, it says so. Returns how to close it without
 * choosing.
 *
 * @param mine whether the reader changed one, which ● marks
 */
export function openExamples(host: HTMLElement, examples: readonly Example[], open: Example, take: (example: Example) => void, closed: () => void = () => {}, mine: (example: Example) => boolean = () => false): () => void {
  const list = el("ul", {});
  const close = el("button", { type: "button", class: "wb-help-close", "aria-label": "Close" }, "✕");
  const panel = el("div", { class: "wb-examples", role: "dialog", "aria-label": "The page's blueprints" }, close, el("p", {}, "Open one of the page's blueprints here. Your changes to each are kept apart, and ● marks those you changed; Reset goes back to the one open."), list);
  const back = keyboardBack(host.ownerDocument);
  let shown = true;
  const shut = () => {
    if (!shown) return;
    shown = false;
    back(panel);
    panel.remove();
    closed();
  };
  close.addEventListener("click", shut);
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    event.preventDefault();
    shut();
  });
  for (const example of examples) {
    const choose = el(
      "button",
      { type: "button", class: example === open ? "current" : undefined },
      el("strong", {}, example.title),
      // Said as what it means, not as a black circle, to whoever hears the list read aloud.
      mine(example) && el("em", { class: "wb-mine", role: "img", "aria-label": "yours", title: "Yours: you changed it, and this browser keeps it so. Reset, with it open, goes back to the page's own." }, "●"),
      example.about ? el("span", {}, example.about) : "",
    );
    choose.addEventListener("click", () => {
      shut();
      take(example);
    });
    list.append(el("li", {}, choose));
  }
  host.append(panel);
  (list.querySelector("button:not(.current)") as HTMLButtonElement | null)?.focus();
  return shut;
}
