/**
 * Whether something else stands over the middle of an element, where a
 * reader would look for it: a bench on the whole window over the site's
 * prompt. What is part of `own` does not count — the line the prompt draws
 * over its own field. When it cannot be told, because the element is not on
 * the page or the browser cannot say what stands where, it is not.
 */
export function isCovered(element: Element, own: Element = element): boolean {
  const page = element.ownerDocument;
  if (!element.isConnected || typeof page.elementFromPoint !== "function") return false;
  const box = element.getBoundingClientRect();
  const over = page.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  return over !== null && !own.contains(over);
}
