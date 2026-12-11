import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import { dismissible } from "./dismissible";

/** What a bench's help says: what it is called, a line for each thing the hands do — the press in bold, then what it does — then, apart and last, a line for each key, and, for a bench with a look of its own, the class it is drawn by. */
export interface Help {
  readonly label: string;
  readonly lines: readonly (readonly [string, string])[];
  readonly keys?: readonly (readonly [string, string])[];
  readonly className?: string;
}

/**
 * What the hands do, said where the hands are, and only there, the page
 * saying where to find it: first how a blueprint is read and changed, then
 * the rest, and the keys last, under their name. Its ✕ closes it, and so does
 * Escape pressed in it, which nothing under it hears, as every panel over a
 * bench closes, a press anywhere else, and an Escape nothing else answered
 * (`dismissible`); the button that opened it, pressed again, is the bench's
 * to close it with. Closed, it gives the keyboard back to where it was, and
 * says so. Returns how to close it.
 */
export function openHelp(host: HTMLElement, help: Help, closed: () => void = () => {}): () => void {
  const line = (press: string, what: string) => el("li", {}, el("strong", {}, press), ` ${what}`);
  const close = el("button", { type: "button", class: "wb-help-close", "aria-label": "Close" }, "✕");
  // The keys last, under their name: a reader who came to read a picture and turn a dial is told first how, and finds the keys after; one
  // who hears the help read aloud goes to them as to a heading, some thousands of pixels down it.
  const keys = help.keys ? [el("h3", { class: "wb-help-keys" }, "Keys"), el("ul", {}, ...help.keys.map(([key, what]) => line(key, what)))] : [];
  const panel = el("div", { class: help.className ?? "wb-help", role: "dialog", "aria-label": help.label }, close, el("ul", {}, ...help.lines.map(([press, what]) => line(press, what))), ...keys);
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
