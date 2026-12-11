import type { Blueprint } from "../../platform/blueprint/Blueprint";
import type { Kit } from "../../platform/blueprint/kitOf";
import { knownAs } from "./said/knownAs";
import { withoutReader } from "./withoutReader";

/** A step that reads what another hands on: by its id, by the name a reader knows it by, and the blueprint with it taken off, reading what the other was handed, where it can be. */
export interface HandedTo {
  readonly node: string;
  readonly name: string;
  readonly off: Blueprint | null;
}

/**
 * The steps a step that changes the rows hands them on to, in the order the
 * blueprint wires them, each by the name a reader knows it by (`knownAs`):
 * what a filter put in applies to, the chart and Each decade, each of which
 * can be taken off it (`withoutReader`). None for a step that hands on no
 * rows — a trend, whose figure only shows what it works out.
 */
export function handsOnTo(blueprint: Blueprint, kit: Kit, step: string): readonly HandedTo[] {
  const kind = kit.kinds.get(blueprint.nodes.find((each) => each.id === step)?.kind ?? "");
  if (kind?.role !== "step") return [];
  const readers = [...new Set(blueprint.wires.filter((wire) => wire.from.node === step).map((wire) => wire.to.node))];
  return readers.map((node) => ({ node, name: knownAs(blueprint, kit, node), off: withoutReader(blueprint, kit, step, node) }));
}
