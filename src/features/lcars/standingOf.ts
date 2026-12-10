import type { Blueprint } from "../../platform/blueprint/Blueprint";
import { schematicOf } from "./schematicOf";

/**
 * What a display draws of a blueprint, with its modules put on the rows a
 * hand put them on, said so that it is the same exactly when what is drawn
 * is: where each module stands, and how each conduit runs. The rows put are
 * not that — a module alone on the last row put a row further down stands
 * where it stood, for a row nothing stands on is closed — and two layouts a
 * reader cannot tell apart are one, which a step for Undo is not.
 *
 * The faces of the modules are not needed: the rows are found without them,
 * and for one blueprint they are the same whatever rows it is drawn on.
 */
export function standingOf(blueprint: Blueprint, put: ReadonlyMap<string, number>): string {
  return JSON.stringify(schematicOf(blueprint, new Map(), put));
}
