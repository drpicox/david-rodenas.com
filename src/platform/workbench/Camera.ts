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

const LEAST = 0.25;
const MOST = 2;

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
 * is, as every map does.
 */
export class Camera {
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
    this.x = px - world.x * zoom;
    this.y = py - world.y * zoom;
  }

  /** Looking at all of something, centred, with a margin, never nearer than as it is. */
  fit(bounds: Box, view: View, margin = 32): void {
    if (bounds.width <= 0 || view.width <= 0 || view.height <= 0) return;
    this.zoom = Math.min(1, Math.max(LEAST, Math.min((view.width - margin * 2) / bounds.width, (view.height - margin * 2) / bounds.height)));
    this.x = (view.width - bounds.width * this.zoom) / 2 - bounds.x * this.zoom;
    this.y = (view.height - bounds.height * this.zoom) / 2 - bounds.y * this.zoom;
  }

  /**
   * A box of the blueprint brought into view, a margin inside its edges, the
   * view moved no more than it has to — and not at all when the box is in
   * view already: whoever is looking keeps what they were looking at, and
   * sees what was added out of sight. A box bigger than the view shows where
   * it begins, its left and top edges.
   */
  reveal(box: Box, view: View, margin = 24): void {
    if (view.width <= 0 || view.height <= 0) return;
    this.x += shiftFor(box.x * this.zoom + this.x, (box.x + box.width) * this.zoom + this.x, view.width, margin);
    this.y += shiftFor(box.y * this.zoom + this.y, (box.y + box.height) * this.zoom + this.y, view.height, margin);
  }

  /** Looking at a point of the blueprint from the middle of the view, as near as it was. */
  centre(point: At, view: View): void {
    this.x = view.width / 2 - point.x * this.zoom;
    this.y = view.height / 2 - point.y * this.zoom;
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
    this.x += to.x - from.x;
    this.y += to.y - from.y;
  }
}
