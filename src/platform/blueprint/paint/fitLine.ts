import { type Markup, tag } from "../tag";
import { PLOT } from "./PLOT";

type Point = readonly [number, number];

/** Something drawn under a line, that its words are not to be written over: a bar, from its left edge to its right and up to its top; a point. */
export interface Mark {
  readonly left: number;
  readonly right: number;
  readonly top: number;
}

const round = (value: number) => Math.round(value * 10) / 10;
/** How far from what is under them the words stand, and how tall a line of them is. */
const AWAY = 6;
const LINE = 10;
/** How wide a letter of them is drawn at the most: as a phone draws them, a picture a third of its size and its words bigger to make up for it. */
const LETTER = 9;
const [TOP, BOTTOM] = [PLOT.pad.top, PLOT.height - PLOT.pad.bottom];

/** Where between two points the line crosses a height: the point there. */
const crossing = ([x1, y1]: Point, [x2, y2]: Point, y: number): Point => [x1 + ((x2 - x1) * (y - y1)) / (y2 - y1), y];

/**
 * A line's points kept inside the frame, from top to bottom: where it runs
 * out of it, it stops at the edge it crosses. A straight line through
 * nights a year can fall below none at its start, and the bars' axis is not
 * stretched down to nights there cannot be to hold it.
 */
function inside(points: readonly Point[]): Point[] {
  const within = (point: Point) => point[1] >= TOP && point[1] <= BOTTOM;
  const edge = (point: Point) => (point[1] < TOP ? TOP : BOTTOM);
  return points.flatMap((point, at) => {
    const before = points[at - 1];
    const after = points[at + 1];
    if (within(point)) return [point];
    // Out of the frame: kept only as the edge it crosses on the way to a point inside.
    return [...(before && within(before) ? [crossing(before, point, edge(point))] : []), ...(after && within(after) ? [crossing(point, after, edge(point))] : [])];
  });
}

/**
 * A straight line fitted through what a picture shows, drawn over it from
 * the first point it was fitted through to the last, dashed, and keyed, so
 * that a line that moves is the same line moving — and, by its end, how
 * much it changes, which is what the words around the picture say of it:
 * +5.65 days a decade. The words end where the line does, and stand over
 * whatever is drawn under them — the line itself, and the marks of the
 * picture, its bars or its points — as near the line as that leaves room,
 * and never out of the frame. Nothing, for fewer than two points in it.
 */
export function fitLine(points: readonly Point[], said: string, marks: readonly Mark[] = []): Markup | null {
  const kept = inside(points);
  // The last of the rest, so that a lone point has a start and no end.
  const [start, end] = [kept[0], kept.slice(1).at(-1)];
  if (start === undefined || end === undefined) return null;
  const d = kept.map(([x, y], at) => `${at === 0 ? "M" : "L"}${round(x)} ${round(y)}`).join(" ");
  // Where the words begin, as wide as they are ever drawn; and, the line being straight, its highest under them is at one end of them or the other.
  const begin = end[0] - said.length * LETTER;
  const from = Math.max(start[0], begin);
  const line = start[1] + ((end[1] - start[1]) * (from - start[0])) / (end[0] - start[0]);
  const under = marks.filter((mark) => mark.right >= begin && mark.left <= end[0]).map((mark) => mark.top);
  const y = Math.max(TOP + LINE, Math.min(line, end[1], ...under) - AWAY);
  return tag("g", { class: "fitted" }, tag("path", { class: "fit", "data-key": "fit", d }), tag("text", { class: "fit-said", "data-key": "fit-said", x: round(end[0]), y: round(y), "text-anchor": "end" }, said));
}
