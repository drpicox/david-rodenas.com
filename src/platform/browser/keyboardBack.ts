/**
 * Where the keyboard is as something opens, given back to it as that closes —
 * a menu, a panel, a name being written. Taken away with the keyboard in it,
 * a panel leaves the keyboard nowhere, on the page's body, where a key is
 * anybody's: the site's prompt takes a letter typed there, unseen under a
 * bench on the whole window. Given back only while the keyboard is still in
 * what closes, since a press elsewhere took it where it is, and not scrolled
 * to, since it was in sight when the panel opened. Called before what closes
 * is taken away.
 */
export function keyboardBack(page: Document): (closing: Element) => void {
  const was = page.activeElement;
  return (closing) => {
    if (!closing.contains(page.activeElement) || !(was instanceof HTMLElement) || was === page.body || !was.isConnected) return;
    was.focus({ preventScroll: true });
  };
}
