import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import { dismissible } from "./dismissible";

/** What a bench's help says: what it is called, a line for each thing the hands do — the keys or the press in bold, then what it does — and, for a bench with a look of its own, the class it is drawn by. */
export interface Help {
  readonly label: string;
  readonly lines: readonly (readonly [string, string])[];
  readonly className?: string;
}

/**
 * What the hands do, said where the hands are: on a bench on the whole
 * window, the page's own words are out of sight. Its ✕ closes it, and so does
 * Escape pressed in it, which nothing under it hears, as every panel over a
 * bench closes, a press anywhere else, and an Escape nothing else answered
 * (`dismissible`); the button that opened it, pressed again, is the bench's
 * to close it with. Closed, it gives the keyboard back to where it was, and
 * says so. Returns how to close it.
 */
export function openHelp(host: HTMLElement, help: Help, closed: () => void = () => {}): () => void {
  const line = (keys: string, what: string) => el("li", {}, el("strong", {}, keys), ` ${what}`);
  const close = el("button", { type: "button", class: "wb-help-close", "aria-label": "Close" }, "✕");
  const panel = el("div", { class: help.className ?? "wb-help", role: "dialog", "aria-label": help.label }, close, el("ul", {}, ...help.lines.map(([keys, what]) => line(keys, what))));
  const back = keyboardBack(host.ownerDocument);
  let open = true;
  const shut = () => {
    if (!open) return;
    open = false;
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
  host.append(panel);
  return shut;
}
