/**
 * How a reader sees a box in the window — an element, or the point a click
 * reaches: whole, in the part of the window nothing drawn over it covers;
 * whether it could be, no taller and no wider than that part; and whether
 * it reaches beyond the window. What covers the window are the bars fixed
 * to its top or its foot, as the prompt is fixed to its foot: half its width
 * or more, no more than half its height, and on top where they are, so that
 * a bar something else covers, as a workbench on the full screen covers the
 * prompt, covers nothing. Measured in the page; decided here, where a test
 * can say what it decides.
 */
export function sightOf(box, bars, window) {
  let top = 0;
  let bottom = window.height;
  for (const bar of bars) {
    if (!bar.onTop || bar.width < window.width / 2 || bar.height > window.height / 2) continue;
    // A pixel either way, since a bar held to an edge is measured in fractions of one.
    if (bar.top < 1) top = Math.max(top, bar.bottom);
    else if (bar.bottom > window.height - 1) bottom = Math.min(bottom, bar.top);
  }
  return {
    clear: { top, bottom },
    whole: box.top >= top && box.bottom <= bottom && box.left >= 0 && box.right <= window.width,
    fits: box.bottom - box.top <= bottom - top && box.right - box.left <= window.width,
    beyond: box.top < 0 || box.bottom > window.height || box.left < 0 || box.right > window.width,
  };
}
