import type { Blueprint } from "../blueprint/Blueprint";
import type { Evaluation } from "../blueprint/Evaluation";
import { sameTable } from "../blueprint/tables/sameTable";
import type { Table } from "../blueprint/Table";

/** A value handed on as it was handed in: the very same, or a table row for row. */
const same = (one: unknown, other: unknown) => Object.is(one, other) || (Array.isArray((one as Table | undefined)?.rows) && Array.isArray((other as Table | undefined)?.rows) && sameTable(one as Table, other as Table));

/** The node, and every node wires bring it to, however far round, going one way along them. */
function along(blueprint: Blueprint, id: string, way: "on" | "back"): ReadonlySet<string> {
  const reached = new Set([id]);
  for (const at of reached) for (const { from, to } of blueprint.wires) if ((way === "on" ? from : to).node === at) reached.add((way === "on" ? to : from).node);
  return reached;
}

/** Whether an edit wrote a node, or wired it otherwise, or put it there: what can change its answer of itself, and not through a node before it. */
function edited(before: Blueprint, after: Blueprint, id: string): boolean {
  const node = after.nodes.find((each) => each.id === id);
  const was = before.nodes.find((each) => each.id === id);
  const into = (blueprint: Blueprint) => JSON.stringify(blueprint.wires.filter((wire) => wire.to.node === id).map(({ from, to }) => [from.node, from.pin, to.pin]).sort());
  return !was || was.kind !== node?.kind || JSON.stringify(was.values) !== JSON.stringify(node.values) || into(before) !== into(after);
}

/**
 * Whether an answer an edit of the reader's own moved was moved by a step
 * they added: the step is on the way to it, the edit was of the step, of
 * the answer or of a node between them, and the step, run, gives on
 * something it was not handed. A dial turned or a source written before the
 * step moves an answer through it, and a picture set otherwise after a step
 * that gives on the very rows it was handed — as a filter does until a value
 * is chosen on it — moves one past it: neither is the step's doing. A
 * picture gives on nothing, and is no step on the way to an answer.
 */
export function movedBy(step: string, answer: string, before: Blueprint, after: Blueprint, evaluation: Evaluation): boolean {
  const result = evaluation.get(step);
  if (result?.state !== "done") return false;
  const handed = Object.values(result.inputs);
  if (!Object.values(result.outputs).some((given) => !handed.some((one) => same(one, given)))) return false;
  const on = along(after, step, "on");
  if (!on.has(answer)) return false;
  const back = along(after, answer, "back");
  return [...on].some((id) => back.has(id) && edited(before, after, id));
}
