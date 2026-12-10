/**
 * The keyboard, on a bench a moment ago, kept on it as it is drawn again: on
 * what it is on, if that still stands on the bench where a hand can reach it,
 * or else on the bench's own place for it. What it was on may have been taken
 * away, hidden or switched off — a node deleted, the pads of a module no
 * longer chosen, Undo once nothing is left to undo — and a browser then
 * leaves the keyboard nowhere, on the page's body, where a key is anybody's:
 * the site's prompt takes it, unseen under a bench on the whole window, where
 * Enter runs it.
 */
export function keyboardKept(bench: Element, home: HTMLElement): void {
  const on = bench.ownerDocument.activeElement;
  const reached = on instanceof HTMLElement && bench.contains(on) && on.closest("[hidden]") === null && !on.matches(":disabled");
  if (!reached) home.focus({ preventScroll: true });
}
