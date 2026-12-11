/** What stands over an element where something was found there: the outermost box around what was found that holds none of the element; nothing, where what was found is part of it, or holds it. */
function coverOf(found: Element | null, element: Element): Element | null {
  if (found === null || element.contains(found) || found.contains(element)) return null;
  let cover = found;
  while (cover.parentElement && !cover.parentElement.contains(element)) cover = cover.parentElement;
  return cover;
}

/**
 * The part of an element a reader sees, from its top down, in its own
 * pixels: inside the window, and clear of whatever stands over it at the
 * top or the foot of that part — the site's prompt, held at the foot of the
 * window, or a line held at its top. Looked for along its left edge, where
 * nothing standing on it, as + and − stand on a canvas, is taken for
 * something over it. Where none of it is seen, it is nothing tall.
 */
export function seenRoomOf(element: Element): { readonly top: number; readonly bottom: number } {
  const page = element.ownerDocument;
  const box = element.getBoundingClientRect();
  let top = Math.max(box.top, 0);
  let bottom = Math.min(box.bottom, page.defaultView?.innerHeight ?? box.bottom);
  if (bottom > top && typeof page.elementFromPoint === "function") {
    const x = box.left + 8;
    const under = coverOf(page.elementFromPoint(x, bottom - 1), element);
    if (under) bottom = Math.min(bottom, under.getBoundingClientRect().top);
    const over = coverOf(page.elementFromPoint(x, top + 1), element);
    if (over) top = Math.max(top, over.getBoundingClientRect().bottom);
  }
  return { top: top - box.top, bottom: Math.max(top, bottom) - box.top };
}
