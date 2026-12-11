/** A rectangle, in whichever units it is said in. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A point, in whichever units it is said in. */
type At = { readonly x: number; readonly y: number };
/** How big the view is, in the canvas's pixels. */
type View = { readonly width: number; readonly height: number };
/** The part of the view a reader sees, from its top down, in its pixels. */
type Seen = { readonly top: number; readonly bottom: number };

/** What Fit looks at: a blueprint's bounds, the farthest it may look from, and what is chosen in it, which it looks at where the whole cannot be seen so near. */
export interface Fitting {
  readonly bounds: Box;
  /** The least it zooms to: LEAST, unless it is asked to stay nearer. */
  readonly least?: number;
  readonly chosen?: Box | null;
  /** How far in from the view's right edge something stands over it, +, − and Fit: the whole is fitted clear of it. */
  readonly aside?: number;
}

const LEAST = 0.25;
const MOST = 2;
/** How far clear of what stands over the view a whole fitted beside it stands: less than a margin, being clear of something drawn, not of the edge of the view. */
const CLEAR = 8;

/** The least a view moves along one way for a span of it — from `start` to `end`, in its pixels — to stand a margin inside a view `size` long: towards its start first, so a span longer than the view shows where it begins. */
function shiftFor(start: number, end: number, size: number, margin: number): number {
  if (start < margin) return margin - start;
  if (end > size - margin) return -Math.min(end - (size - margin), start - margin);
  return 0;
}

/**
 * Where the canvas looks: how far it is moved, and how near. A point on the
 * screen is a point of the blueprint once the move is taken off and the
 * nearness divided out; zooming keeps the point under the pointer where it
 * is, as every map does. It knows whether it still looks as Fit left it: a
 * view no hand has moved since follows the room it is in, fitting again as
 * that changes, where one a hand moved keeps what it was looking at.
 */
export class Camera {
  /** Whether it looks as Fit left it, no hand having moved it since. */
  fitted = false;

  constructor(
    public x = 0,
    public y = 0,
    public zoom = 1,
  ) {}

  /** A point of the canvas element, in pixels, as a point of the blueprint. */
  toWorld(px: number, py: number): { x: number; y: number } {
    return { x: (px - this.x) / this.zoom, y: (py - this.y) / this.zoom };
  }

  /** Nearer or further by a factor, keeping the point under the pointer where it is, and never nearer or further than can be read. */
  zoomAt(px: number, py: number, factor: number): void {
    const zoom = Math.min(MOST, Math.max(LEAST, this.zoom * factor));
    const world = this.toWorld(px, py);
    this.zoom = zoom;
    this.moveTo(px - world.x * zoom, py - world.y * zoom);
    this.fitted = false;
  }

  /** Moved by a hand, so many pixels of the view along and down. */
  panBy(dx: number, dy: number): void {
    this.moveTo(this.x + dx, this.y + dy);
  }

  /** Moved by a hand to look from here; one that did not move it leaves it as it was. */
  moveTo(x: number, y: number): void {
    if (x === this.x && y === this.y) return;
    this.x = x;
    this.y = y;
    this.fitted = false;
  }

  /**
   * Looking at all of something, centred, with a margin, never nearer than as
   * it is, and never further than it is asked to look from. Something too big
   * to be seen whole from there is seen from where it begins, as data flows,
   * left to right — its left edge a margin inside the view's, its height in
   * the middle, or its top where it is taller than the view — or else around
   * what is chosen in it, in the middle of the view: a whole too small to read
   * is only a shape. A whole is fitted clear of what stands over the view's
   * right edge, where something does, as well as a margin inside its edges.
   */
  fit({ bounds, least = LEAST, chosen, aside = 0 }: Fitting, view: View, margin = 32): void {
    if (bounds.width <= 0 || view.width <= 0 || view.height <= 0) return;
    const room = view.width - margin - Math.max(margin, aside + CLEAR);
    const whole = Math.min(room / bounds.width, (view.height - margin * 2) / bounds.height);
    const zoom = Math.min(1, Math.max(least, whole));
    this.zoom = zoom;
    this.fitted = true;
    if (zoom <= whole) {
      this.x = margin + (room - bounds.width * zoom) / 2 - bounds.x * zoom;
      this.y = (view.height - bounds.height * zoom) / 2 - bounds.y * zoom;
    } else if (chosen) {
      this.x = view.width / 2 - (chosen.x + chosen.width / 2) * zoom;
      this.y = view.height / 2 - (chosen.y + chosen.height / 2) * zoom;
    } else {
      this.x = margin - bounds.x * zoom;
      this.y = bounds.height * zoom <= view.height - margin * 2 ? (view.height - bounds.height * zoom) / 2 - bounds.y * zoom : margin - bounds.y * zoom;
    }
  }

  /**
   * The view resized — a window, a phone turned, the whole window taken or
   * given back: looking as Fit left it, it fits again in the room it has now;
   * moved by a hand, it keeps what was in the middle of the view in the
   * middle, as near as it was, where its corner would have stayed put and the
   * blueprint slid off to one side.
   */
  resized(from: View, to: View, again: Fitting | null): void {
    if (this.fitted && again) return this.fit(again, to);
    if (from.width <= 0 || from.height <= 0) return;
    const middle = this.toWorld(from.width / 2, from.height / 2);
    this.x = to.width / 2 - middle.x * this.zoom;
    this.y = to.height / 2 - middle.y * this.zoom;
  }

  /**
   * A box of the blueprint brought into view, a margin inside its edges, the
   * view moved no more than it has to — and not at all when the box is in
   * view already: whoever is looking keeps what they were looking at, and
   * sees what was added out of sight. A box bigger than the view shows where
   * it begins, its left and top edges. In view is in the part of it a reader
   * sees, from `seen.top` down to `seen.bottom`, where the rest runs out of
   * the window or under something held over it; where too little is seen to
   * hold a margin, in the whole view, where the box will be once it is
   * scrolled to.
   */
  reveal(box: Box, view: View, seen: Seen = { top: 0, bottom: view.height }, margin = 24): void {
    if (view.width <= 0 || view.height <= 0) return;
    const { top, bottom } = seen.bottom - seen.top > margin * 2 ? seen : { top: 0, bottom: view.height };
    this.panBy(
      shiftFor(box.x * this.zoom + this.x, (box.x + box.width) * this.zoom + this.x, view.width, margin),
      shiftFor(box.y * this.zoom + this.y - top, (box.y + box.height) * this.zoom + this.y - top, bottom - top, margin),
    );
  }

  /**
   * A box of the blueprint looked at to be read: in the middle of the view,
   * from no further than `least` where it looked from further — on a phone
   * the whole was fitted so far off that a title was three pixels tall —
   * and otherwise as near as it was.
   */
  lookAt(box: Box, view: View, least: number): void {
    if (this.zoom < least) {
      this.zoom = least;
      this.fitted = false;
    }
    this.centre({ x: box.x + box.width / 2, y: box.y + box.height / 2 }, view);
  }

  /** Looking at a point of the blueprint from the middle of the view, as near as it was. */
  centre(point: At, view: View): void {
    this.moveTo(view.width / 2 - point.x * this.zoom, view.height / 2 - point.y * this.zoom);
  }

  /**
   * Two fingers moved on the canvas, from where they were to where they are,
   * in its pixels: nearer as they move apart, further as they come together,
   * and the view carried as far as the point between them moved — so what was
   * between them stays between them, as on any map.
   */
  pinch(before: readonly [At, At], after: readonly [At, At]): void {
    const middle = ([a, b]: readonly [At, At]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const apart = ([a, b]: readonly [At, At]) => Math.hypot(a.x - b.x, a.y - b.y);
    const [from, to] = [middle(before), middle(after)];
    this.zoomAt(from.x, from.y, apart(after) / Math.max(1, apart(before)));
    this.panBy(to.x - from.x, to.y - from.y);
  }
}
