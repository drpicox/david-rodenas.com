import { defineNode } from "../../../platform/blueprint/defineNode";
import { graphTableOf } from "./graphTableOf";

/** A graph as the table of its nodes, every column measured on the way: for any table step, statistic or picture. A graph wired into a table goes this way by itself. */
export const filesNode = defineNode({
  name: "files",
  title: "As a table",
  role: "step",
  shelf: "This site",
  summary: "A graph as the table of its files, or boxes: path, box, lines, how many need it and it needs, and every column measured on the way.",
  sentence: "Turn the graph into a table, a row a file",
  inputs: [{ name: "graph", label: "graph", type: "graph" }],
  outputs: [{ name: "table", label: "table", type: "table" }],
  run: ({ graph }) => ({ outputs: { table: graphTableOf(graph) } }),
});
