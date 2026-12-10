import { numberSaid } from "../numberSaid";
import { type Markup, tag } from "../tag";
import { fitLine } from "./fitLine";
import { PLOT } from "./PLOT";
import { plotFrame } from "./plotFrame";
import { plotSvg } from "./plotSvg";
import { scaleOf } from "./scaleOf";

export interface Bars {
  readonly categories: readonly string[];
  /** One for each category; nothing where nothing was measured, which is a gap and not a zero. */
  readonly values: readonly (number | null)[];
  /** Bars drawn faint: a year not measured whole, a year still running. */
  readonly faded?: readonly boolean[];
  readonly x: string;
  readonly y: string;
  readonly unit?: string;
  /** A straight line to draw over the bars: where it stands at each category, nothing where it was not fitted, and how much it changes, said. */
  readonly line?: { readonly at: readonly (number | null)[]; readonly said: string };
}

/** How much of its band a bar takes: the rest is the air between bars. */
const FILL = 0.78;

/**
 * Bars, one a category, standing on zero — a bar that does not start at zero
 * lies about the size of what it shows. Each says its value when pointed at,
 * and is keyed by its category, so a bar that grows is the same bar growing.
 * A straight line fitted through them is drawn over them, through the middle
 * of each bar it was fitted through, and says beside it how much it changes.
 */
export function barPlot({ categories, values, faded = [], x, y, unit, line }: Bars): Markup {
  const measured = values.filter((value): value is number => value !== null);
  // The axis holds the bars, and the line where it rises above them; below them it stops at the axis, which is not stretched to nights there cannot be.
  const floor = Math.min(0, ...measured);
  const above = (line?.at ?? []).filter((value): value is number => value !== null && value > floor);
  const frame = plotFrame({ label: x, bands: categories }, { label: unit ? `${y} (${unit})` : y, scale: scaleOf([...measured, ...above], { zero: true, room: line ? PLOT.said.room : 0 }) });
  const width = (frame.band?.width ?? 0) * FILL;
  const bars = values.flatMap((value, index) => {
    if (value === null) return [];
    const [top, base] = [frame.y(Math.max(0, value)), frame.y(Math.min(0, value))];
    const category = categories[index] ?? "";
    return [
      tag(
        "rect",
        { class: faded[index] ? "bar faded" : "bar", "data-key": `bar:${category}`, x: round(frame.x(index) - width / 2), y: round(top), width: round(width), height: round(Math.max(0.5, base - top)) },
        tag("title", {}, `${category}: ${numberSaid(value)}${unit ? ` ${unit}` : ""}`),
      ),
    ];
  });
  const points = (line?.at ?? []).flatMap((value, index) => (value === null ? [] : [[frame.x(index), frame.y(value)] as const]));
  // Its words are not written across the bars under them.
  const marks = values.flatMap((value, index) => (value === null ? [] : [{ left: frame.x(index) - width / 2, right: frame.x(index) + width / 2, top: frame.y(Math.max(0, value)) }]));
  const fitted = line ? fitLine(points, line.said, marks) : null;
  return plotSvg(`${y} by ${x}${line ? ", with a straight line" : ""}`, 0, frame.grid, tag("g", { class: "marks" }, bars), ...(fitted ? [fitted] : []));
}

const round = (value: number) => Math.round(value * 10) / 10;
