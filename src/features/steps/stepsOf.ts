import type { Blueprint, PinRef } from "../../platform/blueprint/Blueprint";
import type { Kit } from "../../platform/blueprint/kitOf";
import { workedOutBy } from "../../platform/blueprint/answers/workedOutBy";
import { flowOrderOf } from "./flowOrderOf";

/** A number on the board said with the step whose figure it shows. */
export interface Shown {
  /** The number, by its id. */
  readonly node: string;
  /** Which of the step's figures it shows: the output it is wired from. */
  readonly from: string;
}

/** One step of a blueprint read as a list: a node, and the numbers of the board that only show a figure it works out, said with it. */
export interface Step {
  /** The node, by its id. */
  readonly node: string;
  /** The numbers that show what it works out as they are handed it — Each decade, of a trend — in the order the text writes them. */
  readonly shown: readonly Shown[];
}

/**
 * A blueprint as the steps a reader follows, in the order its data flows:
 * the text's own wherever it is, as it is in most (`flowOrderOf`). A
 * number that shows a figure a step hands it, as it comes, is said with the
 * step that works it out (`workedOutBy`), where How is this worked out?
 * takes a reader, rather than as a step that only shows it: the trend says
 * its change each decade is shown as Each decade. A table shown is a step
 * of its own, since how many of its rows it shows is a reader's to set, and
 * said with the step before it, ten rows shown of twenty kept would be said
 * to be the twenty. The dials are left to the board, where they are
 * turned, and so is a number that only shows a dial's value. A note stays
 * where it is written, and a node of a kind there is none of is a step,
 * whose trouble a reader has to see.
 */
export function stepsOf(blueprint: Blueprint, kit: Kit): readonly Step[] {
  const kindOf = new Map(blueprint.nodes.map((node) => [node.id, kit.kinds.get(node.kind)]));
  const order = flowOrderOf(blueprint).filter((id) => kindOf.get(id)?.role !== "dial");
  // Of a number that shows a figure handed to it, the node that hands it over and the output it comes out of; a number handed nothing, or what is written on it, is its own.
  const shownBy = new Map(
    order.flatMap((id): [string, PinRef][] => {
      const kind = kindOf.get(id);
      if (kind?.inputs.find((pin) => pin.name === kind.shows)?.type !== "number") return [];
      const by = workedOutBy(blueprint, kit, id);
      const wire = blueprint.wires.find((each) => each.to.node === id && each.to.pin === kind.shows && each.from.node === by);
      return wire && kindOf.has(wire.from.node) ? [[id, wire.from]] : [];
    }),
  );
  return order
    .filter((id) => !shownBy.has(id))
    .map((id) => ({
      node: id,
      shown: order.flatMap((other) => {
        const by = shownBy.get(other);
        return by?.node === id ? [{ node: other, from: by.pin }] : [];
      }),
    }));
}
