import type { Blueprint, PinRef } from "../Blueprint";
import type { Evaluation } from "../Evaluation";
import type { Kit } from "../kitOf";
import type { Table } from "../Table";

/** Only a table has rows to count: a number, words, or nothing handed at all, have none. */
const isTable = (value: unknown): value is Table => Array.isArray((value as Partial<Table> | null | undefined)?.rows);

/**
 * The step before a picture that left it no rows to draw: where it stands,
 * the rows it was handed on each table it takes, in their order — one, a
 * filter's; two, a join's; none where it is where the rows come from — and
 * whether a reader writes the rows into it, as into Your numbers, where
 * there are none until they do and nothing it asks for to change.
 */
export interface Emptied {
  readonly node: string;
  readonly handed: readonly number[];
  readonly written: boolean;
}

/**
 * Where every table a picture shows has no rows, the step that left it
 * none, followed back along the tables its rows come through: the nearest
 * that was handed rows and gave none — From hour 16 on, handed 288 — or,
 * where none before it was handed any, where the rows come from, which gave
 * none. A step handed no rows on one side and some on another, as a join
 * is, gave none because of that side, so the step that left that side none
 * is the one named. Nothing where the picture shows rows, or no table, or
 * where no step can be said to have left it so: one that has not run, or a
 * table that comes from nothing.
 */
export function emptiedBy(blueprint: Blueprint, kit: Kit, evaluation: Evaluation, picture: string): Emptied | undefined {
  const byId = new Map(blueprint.nodes.map((node) => [node.id, node]));
  const passed = new Set<string>();
  const into = (node: string, pins: readonly string[]) => blueprint.wires.filter((wire) => wire.to.node === node && pins.includes(wire.to.pin));

  const leftNone = (at: PinRef): Emptied | undefined => {
    if (passed.has(at.node)) return undefined;
    passed.add(at.node);
    const step = byId.get(at.node);
    const kind = step && kit.kinds.get(step.kind);
    const done = evaluation.get(at.node);
    if (kind === undefined || done?.state !== "done") return undefined;
    const gave = done.outputs[at.pin];
    if (!isTable(gave) || gave.rows.length > 0) return undefined;
    const tables = kind.inputs.filter((pin) => pin.type === "table").map((pin) => pin.name);
    const handed = new Map(tables.flatMap((pin) => { const table = done.inputs[pin]; return isTable(table) ? [[pin, table.rows.length] as const] : []; }));
    for (const wire of into(at.node, tables.filter((pin) => handed.get(pin) === 0))) {
      const found = leftNone(wire.from);
      if (found) return found;
    }
    const most = Math.max(0, ...handed.values());
    // A reader writes rows into a box of words a table can be pasted into; an editor worked out from the files, the range of a dial, is none.
    const written = tables.length === 0 && kind.inputs.some(({ editor }) => typeof editor === "object" && editor.kind === "text" && editor.pasted === true);
    return most > 0 || tables.length === 0 ? { node: at.node, handed: [...handed.values()], written } : undefined;
  };

  const node = byId.get(picture);
  const kind = node && kit.kinds.get(node.kind);
  const result = evaluation.get(picture);
  if (kind === undefined || result?.state !== "done") return undefined;
  const shown = kind.shows !== undefined ? [kind.shows] : kind.inputs.filter((pin) => pin.type === "table").map((pin) => pin.name);
  const drawn = shown.map((pin) => result.inputs[pin]).filter(isTable);
  if (drawn.length === 0 || drawn.some((table) => table.rows.length > 0)) return undefined;
  for (const wire of into(picture, shown)) {
    const found = leftNone(wire.from);
    if (found) return found;
  }
  return undefined;
}
