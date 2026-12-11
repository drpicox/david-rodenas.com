import type { Blueprint } from "../../platform/blueprint/Blueprint";
import type { Kit } from "../../platform/blueprint/kitOf";
import { stepsOf } from "./stepsOf";

/**
 * A step by the name a reader knows it by: where it works out a figure the
 * board shows, as a trend works out its change each decade, by the titles
 * of the figures it works out, which is where the reader meets it — Each
 * decade —; or else by its own title, a picture by the title it is drawn
 * under, or its kind's.
 */
export function knownAs(blueprint: Blueprint, kit: Kit, id: string): string {
  const titleOf = (node: string) => {
    const placed = blueprint.nodes.find((each) => each.id === node);
    return placed?.title ?? kit.kinds.get(placed?.kind ?? "")?.title ?? node;
  };
  const shown = stepsOf(blueprint, kit).find((step) => step.node === id)?.shown ?? [];
  return shown.length > 0 ? shown.map((one) => titleOf(one.node)).join(" and ") : titleOf(id);
}
