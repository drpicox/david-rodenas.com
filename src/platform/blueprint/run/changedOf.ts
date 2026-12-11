import type { Done, Evaluation, NodeResult } from "../Evaluation";
import { sameTable } from "../tables/sameTable";
import type { Table } from "../Table";

const isTable = (value: unknown): value is Table => typeof value === "object" && value !== null && Array.isArray((value as Table).rows) && Array.isArray((value as Table).columns);

/** What some words, a picture or a figure are, as a reader would tell two apart: written out, where they are not the same thing. */
const written = (value: unknown) => {
  try {
    return JSON.stringify(value);
  } catch {
    return undefined;
  }
};
const same = (one: unknown, other: unknown) => Object.is(one, other) || (isTable(one) && isTable(other) ? sameTable(one, other) : written(one) !== undefined && written(one) === written(other));

/** Two answers one to whoever reads them: the same words, the same picture, the same things given, a table row for row. */
function sameDone(one: Done, other: Done): boolean {
  const given = new Set([...Object.keys(one.outputs), ...Object.keys(other.outputs)]);
  return one.said === other.said && same(one.painting, other.painting) && [...given].every((pin) => same(one.outputs[pin], other.outputs[pin])) && same([one.settled, one.changes, one.means], [other.settled, other.changes, other.means]);
}

/** Whether a node stands where it stood: the same answer, or failing for the same reason, held back by the same, missing the same. */
function sameResult(one: NodeResult, other: NodeResult): boolean {
  if (one === other) return true;
  if (one.state === "done" && other.state === "done") return sameDone(one, other);
  if (one.state === "done" || other.state === "done") return false;
  const { was: _, ...stands } = one as NodeResult & { was?: Done };
  const { was: __, ...standsToo } = other as NodeResult & { was?: Done };
  return same(stands, standsToo);
}

/** A node whose answer is not there yet: a file is on its way to it, or to a node before it. */
const pending = (result: NodeResult) => result.state === "waiting" || (result.state === "blocked" && result.fetching !== undefined);

/**
 * The nodes whose answer a run gives otherwise than the run before it did:
 * not every one that ran again — turning a dial runs again every node after
 * it — but those a reader could tell apart, by what they say, what they
 * paint, what they give, a table row for row; one that can no longer answer,
 * or answers again; and one new to the blueprint, where there was a run to
 * set it against. A node still waiting for a file, or held back by one that
 * is, has no answer yet to tell apart, and is not one until it has.
 */
export function changedOf(before: Evaluation, after: Evaluation): ReadonlySet<string> {
  const changed = new Set<string>();
  for (const [id, result] of after) {
    const was = before.get(id);
    if (pending(result) || (was === undefined && before.size === 0)) continue;
    if (was === undefined || !sameResult(was, result)) changed.add(id);
  }
  return changed;
}
