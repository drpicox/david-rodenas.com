import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import { workbenchSaid } from "../workbenchSaid";

/** What the hands do, said where the hands are: on a page full screen, the page's own words are out of sight. Closed, it gives the keyboard back to where it was. Returns how to close it. */
export function openHelp(host: HTMLElement): () => void {
  const line = (keys: string, what: string) => el("li", {}, el("strong", {}, keys), ` ${what}`);
  const close = el("button", { type: "button", class: "wb-help-close", "aria-label": "Close" }, "✕");
  const help = el(
    "div",
    { class: "wb-help", role: "dialog", "aria-label": "How to use it" },
    close,
    el("ul", {}, ...workbenchSaid.help.map(([keys, what]) => line(keys, what))),
  );
  const back = keyboardBack(host.ownerDocument);
  const shut = () => {
    back(help);
    help.remove();
  };
  close.addEventListener("click", shut);
  host.append(help);
  return shut;
}
