import { cellOrder } from "../tables/cellOrder";
import { defineNode } from "../defineNode";
import { groupedBy } from "../tables/groupedBy";
import { pickColumn } from "../tables/pickColumn";

/** The rows with the most of a column, or the least: the files most needed, the hottest months; or the hottest month of each year. */
export const topNode = defineNode({
  name: "top",
  title: "Top rows",
  role: "step",
  shelf: "Tables",
  summary: "The rows with the most of a column, or the least, as many as asked: of the whole table, or of each group of rows that share a column.",
  words: ["most", "largest", "highest", "biggest", "best", "rank", "least", "lowest", "smallest"],
  sentence: "Keep the rows with the {end} {by}, {count} of them[ in each {per}]",
  inputs: [
    { name: "table", label: "table", type: "table" },
    { name: "by", label: "by", type: "text", optional: true, editor: { kind: "column", of: "table", numeric: true } },
    { name: "count", label: "how many", type: "number", initial: 10, editor: { kind: "number", min: 1, max: 100, step: 1 } },
    { name: "end", label: "with the", type: "text", initial: "highest", editor: { kind: "choice", choices: [{ value: "highest", label: "most" }, { value: "lowest", label: "least" }] } },
    { name: "per", label: "in each", type: "text", optional: true, editor: { kind: "column", of: "table" }, hint: "as many from each group of rows that share this column, a group after another; from the whole table when left empty" },
  ],
  outputs: [{ name: "table", label: "table", type: "table" }],
  run: (inputs) => {
    const { table } = inputs;
    const by = pickColumn(table, inputs.by, "by", { numeric: true, measured: true });
    const per = inputs.per ? pickColumn(table, inputs.per, "in each") : undefined;
    const sign = inputs.end === "lowest" ? 1 : -1;
    const count = Math.max(0, Math.round(inputs.count));
    const groups = groupedBy(table.rows.filter((row) => typeof row[by.name] === "number"), (row) => per && row[per.name]);
    const rows = [...groups.entries()]
      .sort(([a], [b]) => cellOrder(a, b))
      .flatMap(([, members]) => [...members].sort((a, b) => sign * (Number(a[by.name]) - Number(b[by.name]))).slice(0, count));
    return { outputs: { table: { ...table, rows } }, settled: { by: by.name } };
  },
});
