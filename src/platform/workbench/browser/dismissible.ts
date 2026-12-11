/**
 * A panel over a bench put away as anything opened over a page is: by a
 * press anywhere else — on the page, on the bench, on another of its
 * buttons — and by an Escape nothing else answered, wherever the keyboard
 * is, the site's prompt among those places, which is where a reader looks
 * for a way out of it; one at a time, since it answers that Escape. A press
 * on the button of its own bench that says its panel is open
 * (`aria-expanded`) is that button's, which puts the panel away itself:
 * heard here too, the panel would go as the press began and come back at its
 * click. Gives back how to stop listening, for once the panel has closed,
 * whichever way; a panel taken off the page with what held it, as a bench is
 * by a move to another page without a load, stops of itself, and keeps no
 * Escape from the next.
 *
 * @param byAPress whether a press elsewhere puts it away: not the text's, which is written in while what it says is looked at
 */
export function dismissible(panel: HTMLElement, away: () => void, byAPress = true): () => void {
  const page = panel.ownerDocument;
  const pressed = (event: Event) => {
    if (!panel.isConnected) return stop();
    const target = event.target instanceof Node ? event.target : null;
    if (target === null || panel.contains(target)) return;
    const bench = panel.parentElement?.closest("[data-bench]") ?? panel.parentElement;
    const opener = target instanceof Element ? target.closest('button[aria-expanded="true"]') : null;
    if (opener && bench?.contains(opener)) return;
    away();
  };
  const escaped = (event: KeyboardEvent) => {
    if (!panel.isConnected) return stop();
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
    event.preventDefault();
    away();
  };
  const stop = () => {
    page.removeEventListener("pointerdown", pressed, true);
    page.removeEventListener("keydown", escaped);
  };
  if (byAPress) page.addEventListener("pointerdown", pressed, true);
  page.addEventListener("keydown", escaped);
  return stop;
}
