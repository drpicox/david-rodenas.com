import type { Blueprint } from "../Blueprint";
import { uniqueName } from "../uniqueName";

/** A name for a new node that no node of the blueprint has: its kind's, or its kind's with a number. */
export function freshId(blueprint: Blueprint, base: string): string {
  return uniqueName(base, new Set(blueprint.nodes.map((node) => node.id)));
}
