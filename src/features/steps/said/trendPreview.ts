import { type Fit, fitOf } from "../../../platform/blueprint/statistics/fitOf";
import { cellLabel } from "../../../platform/blueprint/nodes/cellLabel";
import { numericPairs } from "../../../platform/blueprint/nodes/numericPairs";
import { scatterPlot } from "../../../platform/blueprint/paint/scatterPlot";
import type { Table } from "../../../platform/blueprint/Table";
import type { Markup } from "../../../platform/blueprint/tag";

/**
 * A trend drawn under the step that fits it: a dot for each row that holds
 * both numbers, and the straight line least squares fit through them — the
 * line the trend works out, on the very rows it was handed, so that the
 * words an example says of its line can be seen to be so, and which years
 * it was fitted through. With the fit, whose slope is the trend's.
 */
export function trendPreview(table: Table, x: string, y: string): { readonly picture: Markup; readonly fit: Fit } {
  const { xs, ys, rows } = numericPairs(table, x, y);
  const fit = fitOf(xs, ys);
  const keys = table.columns.filter((column) => column.key);
  const named = (row: (typeof rows)[number], at: number) => keys.map((column) => cellLabel(row[column.name])).join(" ") || String(at + 1);
  const points = rows.map((row, at) => ({ x: xs[at] ?? 0, y: ys[at] ?? 0, key: named(row, at) }));
  return { picture: scatterPlot({ points, x, y, fit }), fit };
}
