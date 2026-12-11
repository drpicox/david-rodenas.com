/** How wide the menu is with its words beside its list, and how wide a canvas has to be to have room for it. */
const MENU = { narrow: 280, side: 580 };
/** How much room the menu is opened in, where there is that much: its search, and a few kinds under it. */
const ROOM = 280;

/**
 * Where the menu of kinds stands on a canvas, in the canvas's pixels: where
 * it was asked for, inside the part of the canvas a reader sees, which the
 * window, the site's prompt held at its foot and the line held at its top
 * leave; opened high enough there to have room for most of it, and never
 * taller than that part has room for under where it opens. Where the canvas
 * is wide enough, what a kind does is said beside the list, and the menu is
 * as wide as that, as far to the left as it must be to stand whole on it.
 *
 * @param asked where it was asked for: a wire let go, or where ＋ Node puts what it adds
 * @param seen the part of the canvas a reader sees, from its top down
 * @returns where it stands, and whether the part seen is too short for the room it asks for, so that the canvas is to be brought into view first
 */
export function menuPlacement(
  asked: { readonly left: number; readonly top: number },
  width: number,
  seen: { readonly top: number; readonly bottom: number },
): { readonly left: number; readonly top: number; readonly height: number; readonly side: boolean; readonly cramped: boolean } {
  const side = width >= MENU.side + 16;
  const left = Math.max(4, Math.min(asked.left, width - (side ? MENU.side : MENU.narrow)));
  const top = Math.max(seen.top + 6, Math.min(asked.top, seen.bottom - ROOM));
  return { left, top, height: Math.min(420, seen.bottom - top - 8), side, cramped: seen.bottom - seen.top < ROOM };
}
