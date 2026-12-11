import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";

/**
 * Which of a box's inputs should read what is held, asked at the box, where
 * a press on it found more than one that takes it: a button for each, by its
 * name, with what it would read in place of where something feeds it. The
 * button pressed is the answer, given once the question is put away; Escape,
 * which reaches nothing under it, or a press anywhere else puts it away with
 * none. Arrows move from button to button, and the keyboard begins on the
 * first, so that Enter takes it; put away, it goes back to where it was.
 * Returns how to put it away.
 *
 * @param where where it stands, in the host's own pixels
 */
export function openWhich(
  host: HTMLElement,
  where: { readonly left: number; readonly top: number },
  asked: string,
  choices: readonly { readonly label: string; readonly said?: string }[],
  chose: (at: number) => void,
  closed: () => void,
): () => void {
  const buttons = choices.map((choice) => el("button", { type: "button" }, el("strong", {}, choice.label), ...(choice.said ? [el("span", {}, choice.said)] : [])));
  const which = el("div", { class: "wb-which", role: "dialog", "aria-label": asked, style: `left: ${Math.round(where.left)}px; top: ${Math.round(where.top)}px` }, el("p", {}, asked), ...buttons);
  const page = host.ownerDocument;
  const back = keyboardBack(page);
  // Put away, it hears no press any more.
  const listening = new AbortController();
  const close = () => {
    if (listening.signal.aborted) return;
    listening.abort();
    back(which);
    which.remove();
    closed();
  };
  const outside = (event: Event) => {
    if (!which.contains(event.target as Node)) close();
  };
  buttons.forEach((button, at) =>
    button.addEventListener("click", () => {
      close();
      chose(at);
    }),
  );
  which.addEventListener("keydown", (event) => {
    const at = buttons.indexOf(page.activeElement as HTMLButtonElement);
    if (event.key === "Escape") close();
    // Past either end there is no button, and the keyboard stays where it is.
    else if (event.key === "ArrowDown") buttons[at + 1]?.focus();
    else if (event.key === "ArrowUp") buttons[at - 1]?.focus();
    else return;
    // The bench under it lets go of one thing at Escape: here, the question is that one thing.
    event.stopPropagation();
    event.preventDefault();
  });
  host.append(which);
  buttons[0]?.focus({ preventScroll: true });
  // Heard before anything under it, which may keep a press to itself.
  page.addEventListener("pointerdown", outside, { capture: true, signal: listening.signal });
  return close;
}
