import { peekOf } from "../../../platform/blueprint/run/peekOf";

type Kit = Parameters<typeof peekOf>[2];

/** How a step stands after a run, as far as its rows go: whether it gave anything, and what. */
interface Ran {
  readonly state: string;
  readonly outputs?: Readonly<Record<string, unknown>>;
}

/**
 * The rows a step gave, to be shown under it: its first table, as the canvas
 * peeks at what flows out of a node (`peekOf`) — its first rows, and what its
 * columns are where they say. None, for a step that gives no table, or has
 * not given one yet.
 */
export function rowsShownOf(kit: Kit, kind: string, ran: Ran | undefined): string | null {
  const output = kit.kinds.get(kind)?.outputs.find((each) => each.type === "table");
  if (!output || ran?.state !== "done" || !ran.outputs || !(output.name in ran.outputs)) return null;
  return peekOf(ran.outputs[output.name], output.type, kit).html;
}
