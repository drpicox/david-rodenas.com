import type { Blueprint } from "../../platform/blueprint/Blueprint";
import type { Kit } from "../../platform/blueprint/kitOf";
import { workedOutBy } from "../../platform/blueprint/workedOutBy";
import { flowOrderOf } from "./flowOrderOf";

/** One step of a blueprint read as a list: a node, and the pictures of the board that only show what it works out, said with it. */
export interface Step {
  /** The node, by its id. */
  readonly node: string;
  /** The pictures that show what it works out as they are handed it — Each decade, of a trend — in the order the text writes them. */
  readonly shown: readonly string[];
}

/**
 * A blueprint as the steps a reader follows, in the order its data flows:
 * the text's own wherever it is, as it is in most (`flowOrderOf`). A
 * picture that shows what a step hands it as it comes, a number, a table,
 * is said with the step that works it out (`workedOutBy`), where How is
 * this worked out? takes a reader, rather than as a step that only shows
 * it: the trend says its change each decade is shown as Each decade. The
 * dials are left to the board, where they are turned, and so is a picture
 * that only shows a dial's value. A note stays where it is written, and a
 * node of a kind there is none of is a step, whose trouble a reader has to
 * see.
 */
export function stepsOf(blueprint: Blueprint, kit: Kit): readonly Step[] {
  const kindOf = new Map(blueprint.nodes.map((node) => [node.id, kit.kinds.get(node.kind)]));
  const order = flowOrderOf(blueprint).filter((id) => kindOf.get(id)?.role !== "dial");
  // Where a picture shows what is handed it, the node that hands it over; a picture handed nothing, or what is written on it, is its own.
  const shownBy = new Map(
    order.map((id) => {
      const by = kindOf.get(id)?.shows === undefined ? id : workedOutBy(blueprint, kit, id);
      return [id, by !== null && kindOf.has(by) ? by : id];
    }),
  );
  return order.filter((id) => shownBy.get(id) === id).map((id) => ({ node: id, shown: order.filter((other) => other !== id && shownBy.get(other) === id) }));
}
