import { filterRefit } from "../filterRefit";
import { keptRows } from "../keptRows";
import type { NodeKind } from "../NodeKind";
import { pickColumn } from "../pickColumn";
import { ROW_TESTS, type RowTest } from "../ROW_TESTS";
import type { Table } from "../Table";

/** Only the rows whose column is as asked: a month of summer, the years between two, a file in one box, the rows that have a value. */
export const keepNode: NodeKind = {
  name: "keep",
  title: "Keep rows",
  role: "step",
  shelf: "Tables",
  summary: "Only the rows whose column is as asked: equal to a value, above or below it, between two, one of several, containing some words, holding something or nothing.",
  words: ["filter", "where", "only", "select", "exclude", "remove"],
  plain: { title: "Keep some rows" },
  sentence: "Keep the rows where {column} {is}[ {value}]",
  inputs: [
    { name: "table", label: "table", type: "table" },
    { name: "column", label: "column", type: "text", optional: true, editor: { kind: "column", of: "table" } },
    { name: "is", label: "is", type: "text", initial: "equals" satisfies RowTest, editor: { kind: "choice", choices: Object.entries(ROW_TESTS).map(([value, test]) => ({ value, label: test.label })) } },
    { name: "value", label: "value", type: "text", initial: "", editor: { kind: "values", of: "table", column: "column", test: "is" }, hint: "a number or a word; two, for between, as 2000 2020; several, for one of, as 6 7 8" },
  ],
  outputs: [{ name: "table", label: "table", type: "table" }],
  run: (inputs) => {
    const table = inputs["table"] as Table;
    const column = pickColumn(table, inputs["column"] as string | undefined, "column");
    const { rows, asked } = keptRows(table.rows, column.name, inputs["is"], inputs["value"]);
    return { outputs: { table: { ...table, rows } }, said: `${rows.length} of ${table.rows.length} rows${asked ? "" : " · choose a value"}`, settled: { column: column.name } };
  },
  refit: (pin, values, handed) => {
    const table = handed["table"] as Table | undefined;
    return table ? filterRefit(table, pin, values, handed, (name) => pickColumn(table, name, "column")) : undefined;
  },
};
