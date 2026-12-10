import type { Blueprint, PlacedNode } from "../blueprint/Blueprint";
import type { Evaluation, NodeResult } from "../blueprint/Evaluation";
import type { Kit } from "../blueprint/kitOf";
import type { Painting } from "../blueprint/NodeKind";

/** A picture on the board, or why there is none yet. */
export interface Card {
  readonly node: string;
  readonly title: string;
  readonly painting?: Painting;
  readonly problem?: string;
  /** What it lacks a wire into, to be painted at all: the names of its inputs. */
  readonly missing?: readonly string[];
  readonly waiting?: boolean;
}

/** The node a node held back is held back by in the end: back along what held each, the first that was not held back itself. */
function holderOf(id: string, evaluation: Evaluation): { readonly id: string; readonly result: NodeResult | undefined } {
  const passed = new Set<string>();
  let [at, result] = [id, evaluation.get(id)];
  while (result?.state === "blocked" && !passed.has(at)) {
    passed.add(at);
    [at, result] = [result.by, evaluation.get(result.by)];
  }
  return { id: at, result };
}

/**
 * The pictures of a blueprint's board, as a run of it left them: one for
 * every node that paints, in the order the blueprint has them, each under
 * its node's title — or saying why there is none, where the node failed or
 * lacks a wire, or where a node before it failed, however far back it
 * stands, which one, by its title, and why; or waiting, where it has not
 * answered yet.
 */
export function cardsOf(blueprint: Blueprint, kit: Kit, evaluation: Evaluation): Card[] {
  const byId = new Map(blueprint.nodes.map((node) => [node.id, node]));
  const titleOf = (node: PlacedNode) => node.title ?? kit.kinds.get(node.kind)?.title ?? node.kind;
  /** A node before one held back that failed, by its title, and why: what a picture after it says, where it would say it was fetching a file no one is bringing. */
  const failedBefore = (id: string): string | undefined => {
    const holder = holderOf(id, evaluation);
    const node = byId.get(holder.id);
    return node && holder.result?.state === "failed" ? `Held back: ${titleOf(node)} cannot run — ${holder.result.message}` : undefined;
  };
  return blueprint.nodes
    .filter((node) => kit.kinds.get(node.kind)?.role === "paint")
    .map((node): Card => {
      const result = evaluation.get(node.id);
      const title = titleOf(node);
      if (result?.state === "done" && result.painting) return { node: node.id, title, painting: result.painting };
      if (result?.state === "failed") return { node: node.id, title, problem: result.message };
      if (result?.state === "missing") return { node: node.id, title, missing: result.pins };
      const held = result?.state === "blocked" ? failedBefore(node.id) : undefined;
      return held ? { node: node.id, title, problem: held } : { node: node.id, title, waiting: true };
    });
}
