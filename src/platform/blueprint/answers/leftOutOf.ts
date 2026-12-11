import type { Blueprint } from "../Blueprint";
import type { Evaluation } from "../Evaluation";
import type { Kit } from "../kitOf";
import { rowsLeftOut } from "../tables/rowsLeftOut";
import type { Table } from "../Table";

const and = (names: readonly string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? ""));

/**
 * The rows the steps before a picture left out of what it shows, where so
 * few that a reader can be told which, by the step that left them out:
 * 2005 and 2026 left out by Only the whole years, under a change each
 * decade worked out without them. Followed from what the picture shows —
 * a number, the input it shows; a chart, the tables it draws — back along
 * the tables its rows come through, never along a number a step was only
 * handed. A row is named by its table's keys, a year, or else by its first
 * column. Nothing where no step left a row out, nor where one left out
 * more than can be named in a line, since naming only some would say that
 * the rest were there.
 */
export function leftOutOf(blueprint: Blueprint, kit: Kit, evaluation: Evaluation, picture: string): string | undefined {
  const byId = new Map(blueprint.nodes.map((node) => [node.id, node]));
  const node = byId.get(picture);
  const kind = node && kit.kinds.get(node.kind);
  if (kind === undefined) return undefined;
  const shown = kind.shows !== undefined ? [kind.shows] : kind.inputs.filter((pin) => pin.type === "table").map((pin) => pin.name);
  const ahead = blueprint.wires.filter((wire) => wire.to.node === picture && shown.includes(wire.to.pin)).map((wire) => wire.from.node);
  const passed = new Set<string>();
  const said: string[] = [];
  for (let at = ahead.pop(); at !== undefined; at = ahead.pop()) {
    if (passed.has(at)) continue;
    passed.add(at);
    const step = byId.get(at);
    const stepKind = step && kit.kinds.get(step.kind);
    if (stepKind === undefined) continue;
    const result = evaluation.get(at);
    if (result?.state !== "done") continue;
    const tables = stepKind.inputs.filter((pin) => pin.type === "table");
    for (const into of tables) {
      const handed = result.inputs[into.name] as Table | undefined;
      if (handed === undefined) continue;
      for (const out of stepKind.outputs.filter((pin) => pin.type === "table")) {
        const gave = result.outputs[out.name] as Table | undefined;
        const left = gave && rowsLeftOut(handed, gave);
        if (left === undefined || left.count === 0) continue;
        if (left.named === undefined) return undefined;
        said.push(`${and(left.named)} left out by ${step?.title ?? stepKind.title}`);
      }
    }
    for (const wire of blueprint.wires) if (wire.to.node === at && tables.some((pin) => pin.name === wire.to.pin)) ahead.push(wire.from.node);
  }
  return said.length > 0 ? said.join("; ") : undefined;
}
