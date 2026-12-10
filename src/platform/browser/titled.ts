/**
 * A control's name, said over it where the pointer rests and read aloud by
 * a reader of the screen: Undo's, which names what it would take back. It is
 * written only where it changed, since a bench draws its controls again after
 * every edit and every run, and a name written again is a change to whoever
 * listens for one.
 */
export function titled(element: HTMLElement, title: string): void {
  if (element.title === title && element.getAttribute("aria-label") === title) return;
  element.title = title;
  element.setAttribute("aria-label", title);
}
