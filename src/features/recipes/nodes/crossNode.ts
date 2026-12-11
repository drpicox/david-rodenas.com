import { defineNode } from "../../../platform/blueprint/defineNode";
import { CAPTION } from "../../../platform/blueprint/nodes/CAPTION";
import { correlationNode } from "../../../platform/blueprint/nodes/correlationNode";
import { joinNode } from "../../../platform/blueprint/nodes/joinNode";
import { keepNode } from "../../../platform/blueprint/nodes/keepNode";
import { scatterNode } from "../../../platform/blueprint/nodes/scatterNode";
import { seasonNode } from "../../../platform/blueprint/nodes/seasonNode";
import { pickColumn } from "../../../platform/blueprint/tables/pickColumn";
import type { RowTest } from "../../../platform/blueprint/tables/ROW_TESTS";
import type { Table } from "../../../platform/blueprint/Table";

const keyed = (table: Table, name: string) => table.columns.some((column) => column.name === name && column.key);

/**
 * On trial: what the examples that cross the weather and the air do in six
 * small nodes, in one. The two tables joined on the keys they share, kept to
 * what was measured whole, the season taken out — and the years — when they
 * are months of years, and a column of one against a column of the other:
 * their correlation, and a scatter. It runs the small nodes themselves, one
 * after another, so it says what they would.
 */
export const crossNode = defineNode({
  name: "cross",
  title: "Cross two sources",
  role: "paint",
  shelf: "Recipes",
  flag: "recipes",
  summary: "Two tables in one node: joined on the keys they share, kept to what was measured whole, the season and the years taken out if asked, and a column of one against a column of the other — their correlation, and a scatter.",
  plain: { summary: "Two tables in one box: joined on the keys they share, kept to what was measured whole, the season and the years taken out if asked, and a column of one against a column of the other — their correlation, and a scatter." },
  sentence: "Set the rows of {left} beside those of {right}, keep what was measured whole, take out {out}, and measure how nearly {x} and {y} go up and down together, drawing their dots[, captioned {caption}]",
  inputs: [
    { name: "left", label: "one", type: "table" },
    { name: "right", label: "the other", type: "table" },
    { name: "x", label: "x, of the one", type: "text", optional: true, editor: { kind: "column", of: "left", numeric: true } },
    { name: "y", label: "y, of the other", type: "text", optional: true, editor: { kind: "column", of: "right", numeric: true } },
    {
      name: "out",
      label: "taking out",
      type: "text",
      initial: "both",
      editor: {
        kind: "choice",
        choices: [
          { value: "nothing", label: "nothing" },
          { value: "season", label: "the season" },
          { value: "both", label: "the season and the years" },
        ],
      },
    },
    CAPTION.pin,
  ],
  outputs: [
    { name: "r", label: "r", type: "number" },
    { name: "table", label: "what is left", type: "table" },
  ],
  run: (inputs, context) => {
    const { left, right, out } = inputs;
    const x = pickColumn(left, inputs.x, "x, of the one", { numeric: true, measured: true });
    const y = pickColumn(right, inputs.y, "y, of the other", { numeric: true, measured: true });
    const join = joinNode.run({ left, right }, context);
    const joined = join.outputs.table;
    // The join renames a column of the other that the one has already, as it would by hand — tx beside tx is tx2 — so the other's is found where it went.
    const on = String(join.settled?.on ?? "").split(" ");
    const theirs = right.columns.filter((column) => !on.includes(column.name)).findIndex((column) => column.name === y.name);
    const yName = joined.columns[left.columns.length + theirs]?.name ?? y.name;
    const whole = joined.columns.some((column) => column.name === "whole") ? keepNode.run({ table: joined, column: "whole", is: "equals" satisfies RowTest, value: "yes" }, context).outputs.table : joined;
    const monthly = keyed(whole, "year") && keyed(whole, "month");
    const seasonless = monthly && out !== "nothing" ? seasonNode.run({ table: whole, by: "month" }, context).outputs.table : whole;
    const left2 = monthly && out === "both" ? seasonNode.run({ table: seasonless, by: "year" }, context).outputs.table : seasonless;
    const pair = { table: left2, x: x.name, y: yName };
    const correlation = correlationNode.run({ ...pair, of: "values" }, context);
    const scatter = scatterNode.run({ ...pair, ...(left2.columns.some((column) => column.name === "season") && { colour: "season" }), fit: true, caption: inputs.caption }, context);
    return { outputs: { r: correlation.outputs.r, table: left2 }, ...(scatter.painting && { painting: scatter.painting }), ...(correlation.said && { said: correlation.said }), settled: { x: x.name, y: y.name } };
  },
});
