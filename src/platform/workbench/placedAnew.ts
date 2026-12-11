import type { Blueprint } from "../blueprint/Blueprint";
import type { Kit } from "../blueprint/kitOf";
import { type Scene, sceneOf } from "./sceneOf";
import { type Placing, spotFor } from "./spotFor";

/**
 * Where a node is to stand beside what stands already, as a hand would have
 * put it: after the nodes standing that feed it; before the input of one it
 * feeds, as a dial stands; under the node the text writes before it, as a
 * note stands under what it is about; or else at the top left of the rest.
 */
function placingOf(blueprint: Blueprint, id: string, standing: ReadonlySet<string>, scene: Scene): Placing {
  const feeds = blueprint.wires.filter((wire) => wire.to.node === id && standing.has(wire.from.node));
  const [first] = feeds;
  if (first) return { after: feeds.map((wire) => wire.from), into: first.to.pin };
  const fed = blueprint.wires.find((wire) => wire.from.node === id && standing.has(wire.to.node));
  if (fed) return { before: fed.to, out: fed.from.pin };
  const corner = { x: scene.bounds?.x ?? 0, y: scene.bounds?.y ?? 0 };
  const before = blueprint.nodes
    .slice(0, blueprint.nodes.findIndex((node) => node.id === id))
    .reverse()
    .find((node) => standing.has(node.id));
  return before ? { below: before.id, at: corner } : { at: corner };
}

/**
 * The nodes a text written by hand names anew, standing where a hand would
 * have put them, one at a time, in the order the text writes them, and
 * never on another node: each beside what stands already (`placingOf`),
 * where its line does not say where — one fed by another named anew once
 * that one stands, whichever the text writes first. Nothing else moves: a
 * node the text named before stands where it stood.
 */
export function placedAnew(blueprint: Blueprint, kit: Kit, anew: readonly string[]): Blueprint {
  // Each node's shape, as the canvas draws it, wherever it stands.
  const shapes = new Map(sceneOf(blueprint, kit).nodes.map((node) => [node.id, node.shape]));
  let laid = blueprint;
  for (let left = [...anew]; left.length > 0; ) {
    const waiting = new Set(left);
    const standing = new Set(laid.nodes.map((node) => node.id).filter((id) => !waiting.has(id)));
    const touches = (id: string) => laid.wires.some((wire) => (wire.to.node === id && standing.has(wire.from.node)) || (wire.from.node === id && standing.has(wire.to.node)));
    const id = left.find(touches) ?? (left[0] as string);
    const shape = shapes.get(id);
    left = left.filter((each) => each !== id);
    if (!shape) continue;
    const scene = sceneOf({ nodes: laid.nodes.filter((node) => standing.has(node.id)), wires: laid.wires.filter((wire) => standing.has(wire.from.node) && standing.has(wire.to.node)) }, kit);
    const at = spotFor(scene, placingOf(laid, id, standing, scene), shape);
    laid = { ...laid, nodes: laid.nodes.map((node) => (node.id === id ? { ...node, x: at.x, y: at.y } : node)) };
  }
  return laid;
}
