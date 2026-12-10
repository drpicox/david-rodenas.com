import { type Markup, tag } from "../tag";
import { PLOT } from "./PLOT";

type Point = readonly [number, number];

const round = (value: number) => Math.round(value * 10) / 10;
/** How far from its end the words stand, and how tall a line of them is. */
const AWAY = 6;
const LINE = 10;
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
 * +5.65 days a decade. The words stand on the side of the line it leaves
 * clear along them: over a line that rises to its end, under one that
 * falls to it. Nothing, for fewer than two points in the frame.
 */
export function fitLine(points: readonly Point[], said: string): Markup | null {
  const kept = inside(points);
  // The last of the rest, so that a lone point has a start and no end.
  const [start, end] = [kept[0], kept.slice(1).at(-1)];
  if (start === undefined || end === undefined) return null;
  const d = kept.map(([x, y], at) => `${at === 0 ? "M" : "L"}${round(x)} ${round(y)}`).join(" ");
  const falls = end[1] > start[1];
  const y = falls ? Math.min(BOTTOM - AWAY, end[1] + AWAY + LINE) : Math.max(TOP + LINE, end[1] - AWAY);
  return tag("g", { class: "fitted" }, tag("path", { class: "fit", "data-key": "fit", d }), tag("text", { class: "fit-said", "data-key": "fit-said", x: round(end[0]), y: round(y), "text-anchor": "end" }, said));
}
