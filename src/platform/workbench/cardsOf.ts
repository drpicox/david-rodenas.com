import type { Blueprint, PlacedNode } from "../blueprint/Blueprint";
import { type Emptied, emptiedBy } from "../blueprint/answers/emptiedBy";
import type { Evaluation, NodeResult } from "../blueprint/Evaluation";
import { footOf } from "../blueprint/run/footOf";
import type { Kit } from "../blueprint/kitOf";
import { leftOutOf } from "../blueprint/answers/leftOutOf";
import type { Painting } from "../blueprint/NodeKind";

/** A picture on the board, or why there is none: what a board needs to show it, in no one's words yet. */
export interface Card {
  readonly node: string;
  readonly title: string;
  /** What it painted. */
  readonly painting?: Painting;
  /** What it painted the last time it could, where this run cannot paint it anew: to be shown as no longer so, beside why. */
  readonly was?: Painting;
  /** Why its own node could not paint it, as its foot says it: what it said when it failed, or where to choose what it reads from. */
  readonly problem?: string;
  /** The node before it that holds it back, however far back it stands: where it stands, to take a reader there, its title, and how it stands, to say why. */
  readonly held?: { readonly node: string; readonly title: string; readonly kind: string; readonly result: NodeResult | undefined };
  /** A file it needs is on its way: it is painted once that comes. */
  readonly waiting?: boolean;
  /** The few rows a step before it left out of what it shows, and which step: 2005 and 2026 left out by Only the whole years. */
  readonly leftOut?: string;
  /** Where it was drawn with no rows, the step before it that left it none: where it stands, to take a reader there, its title, the rows it was handed on each side, none where it is where the rows come from, and whether a reader writes them into it. */
  readonly emptied?: Emptied & { readonly title: string };
  /** A note's words, which no picture stands over and nothing works out: titled only where a reader gave it a title. */
  readonly note?: true;
}

/**
 * The pictures of a blueprint's board, as a run of it left them: one for
 * every node that paints, in the order the blueprint has them, each under
 * its node's title — or saying why there is none: its node failed or lacks
 * a wire, said as its foot says it, so that the board and the canvas give
 * one instruction; a node before it, however far back, cannot run, which
 * one; or a file is on its way; and, where a run cannot paint it anew, with
 * the last picture there was. Under a picture, the few rows a step before it
 * left out of what it shows, which a reader would otherwise take it to hold;
 * over one drawn with no rows, which step left it none.
 * Before the blueprint has run, nothing is said of it. A note stands among
 * them where the blueprint has it, with its words, under the title a reader
 * gave it, if any: a note of no words, or none yet, is not on the board.
 */
export function cardsOf(blueprint: Blueprint, kit: Kit, evaluation: Evaluation): Card[] {
  const byId = new Map(blueprint.nodes.map((node) => [node.id, node]));
  const titleOf = (node: PlacedNode) => node.title ?? kit.kinds.get(node.kind)?.title ?? node.kind;
  const roleOf = (node: PlacedNode) => kit.kinds.get(node.kind)?.role;
  return blueprint.nodes
    .filter((node) => roleOf(node) === "paint" || roleOf(node) === "note")
    .map((node): Card => {
      const result = evaluation.get(node.id);
      const card: Card = roleOf(node) === "note" ? { node: node.id, title: node.title ?? "", note: true } : { node: node.id, title: titleOf(node) };
      if (result === undefined || result.state === "unknown") return card;
      if (result.state === "done") {
        if (!result.painting) return card;
        const leftOut = leftOutOf(blueprint, kit, evaluation, node.id);
        const emptied = emptiedBy(blueprint, kit, evaluation, node.id);
        const by = emptied && byId.get(emptied.node);
        return { ...card, painting: result.painting, ...(leftOut && { leftOut }), ...(emptied && { emptied: { ...emptied, title: by ? titleOf(by) : emptied.node } }) };
      }
      const kept: Card = result.was?.painting ? { ...card, was: result.was.painting } : card;
      if (result.state === "failed" || result.state === "missing") return { ...kept, problem: footOf(result, node.kind).said };
      if (result.state === "waiting" || result.fetching !== undefined) return { ...kept, waiting: true };
      const holder = byId.get(result.by);
      return { ...kept, held: { node: result.by, title: holder ? titleOf(holder) : result.by, kind: holder?.kind ?? "", result: evaluation.get(result.by) } };
    })
    .filter((card) => !card.note || card.painting !== undefined || card.was !== undefined);
}
