import type { Blueprint } from "../../../platform/blueprint/Blueprint";
import type { Kit } from "../../../platform/blueprint/kitOf";
import { stepsOf } from "../stepsOf";

/**
 * A step by the name a reader knows it by, the one name a list calls it by
 * wherever it names it: its own title, where the page or a reader wrote
 * one, so that a step renamed is called what it was named; else, where it
 * works out a figure the board shows, as a trend works out its change each
 * decade, by the titles of the figures it works out, which is where the
 * reader meets it — Each decade —; else by its kind's title.
 */
export function knownAs(blueprint: Blueprint, kit: Kit, id: string): string {
  const titleOf = (node: string) => {
    const placed = blueprint.nodes.find((each) => each.id === node);
    return placed?.title ?? kit.kinds.get(placed?.kind ?? "")?.title ?? node;
  };
  if (blueprint.nodes.find((each) => each.id === id)?.title) return titleOf(id);
  const shown = stepsOf(blueprint, kit).find((step) => step.node === id)?.shown ?? [];
  return shown.length > 0 ? shown.map((one) => titleOf(one.node)).join(" and ") : titleOf(id);
}
