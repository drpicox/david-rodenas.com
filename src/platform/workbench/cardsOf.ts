import type { Blueprint, PlacedNode } from "../blueprint/Blueprint";
import type { Evaluation, NodeResult } from "../blueprint/Evaluation";
import { footOf } from "../blueprint/footOf";
import type { Kit } from "../blueprint/kitOf";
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
}

/**
 * The pictures of a blueprint's board, as a run of it left them: one for
 * every node that paints, in the order the blueprint has them, each under
 * its node's title — or saying why there is none: its node failed or lacks
 * a wire, said as its foot says it, so that the board and the canvas give
 * one instruction; a node before it, however far back, cannot run, which
 * one; or a file is on its way; and, where a run cannot paint it anew, with
 * the last picture there was. Before the blueprint has run, nothing is said
 * of it.
 */
export function cardsOf(blueprint: Blueprint, kit: Kit, evaluation: Evaluation): Card[] {
  const byId = new Map(blueprint.nodes.map((node) => [node.id, node]));
  const titleOf = (node: PlacedNode) => node.title ?? kit.kinds.get(node.kind)?.title ?? node.kind;
  return blueprint.nodes
    .filter((node) => kit.kinds.get(node.kind)?.role === "paint")
    .map((node): Card => {
      const result = evaluation.get(node.id);
      const card: Card = { node: node.id, title: titleOf(node) };
      if (result === undefined || result.state === "unknown") return card;
      if (result.state === "done") return result.painting ? { ...card, painting: result.painting } : card;
      const kept: Card = result.was?.painting ? { ...card, was: result.was.painting } : card;
      if (result.state === "failed" || result.state === "missing") return { ...kept, problem: footOf(result, node.kind).said };
      if (result.state === "waiting" || result.fetching !== undefined) return { ...kept, waiting: true };
      const holder = byId.get(result.by);
      return { ...kept, held: { node: result.by, title: holder ? titleOf(holder) : result.by, kind: holder?.kind ?? "", result: evaluation.get(result.by) } };
    });
}
