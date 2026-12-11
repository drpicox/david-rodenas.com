import type { Blueprint } from "../Blueprint";
import type { Kit } from "../kitOf";
import { reachesAnswer } from "./reachesAnswer";

/**
 * The nodes of a blueprint that change no answer, whatever is done to them:
 * those on the way to no picture of the board (`reachesAnswer`), which every
 * place that draws a node marks, and its foot says. None while nothing
 * paints, where every node would be, and the board already says how to add
 * a picture; never a note, which answers nothing and is not asked to.
 */
export function noAnswerOf(blueprint: Blueprint, kit: Kit): ReadonlySet<string> {
  const roleOf = (kind: string) => kit.kinds.get(kind)?.role;
  if (!blueprint.nodes.some((node) => roleOf(node.kind) === "paint")) return new Set();
  return new Set(blueprint.nodes.filter((node) => roleOf(node.kind) !== "note" && !reachesAnswer(blueprint, kit, node.id)).map((node) => node.id));
}
