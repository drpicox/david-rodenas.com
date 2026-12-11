import type { Blueprint, PinRef } from "../../blueprint/Blueprint";
import type { Kit } from "../../blueprint/kitOf";
import { type Scene, sceneOf } from "./sceneOf";
import { type Placing, spotFor } from "./spotFor";

/**
 * How the bench stands a step it puts in after what it follows, making room
 * for it before what reads it (OpenBlueprint's `StepPlaced`): said again
 * here, not imported, since an arrow more from this file would make the
 * deepest core of the source deeper than the ratchet holds.
 */
type StepStood = (blueprint: Blueprint, step: { readonly id: string; readonly feeds: readonly PinRef[]; readonly into: string; readonly readers: readonly string[] }) => Blueprint;

/**
 * Where a node fed by nothing that stands is to stand beside what stands
 * already, as a hand would have put it: before the input of one it feeds, as
 * a dial stands; under the node the text writes before it, as a note stands
 * under what it is about; or else at the top left of the rest.
 */
function placingOf(blueprint: Blueprint, id: string, standing: ReadonlySet<string>, scene: Scene): Placing {
  const fed = blueprint.wires.find((wire) => wire.from.node === id && standing.has(wire.to.node));
  if (fed) return { before: fed.to, out: fed.from.pin };
  const corner = { x: scene.bounds?.x ?? 0, y: scene.bounds?.y ?? 0 };
  const before = blueprint.nodes
    .slice(0, blueprint.nodes.findIndex((node) => node.id === id))
    .reverse()
    .find((node) => standing.has(node.id));
  return before ? { below: before.id, at: corner } : { at: corner };
}

/** The nodes standing that read what a node gives, wired from it, or from a node still to stand that it feeds: what is to stand after it, as a chain is drawn. */
function readersOf(blueprint: Blueprint, id: string, standing: ReadonlySet<string>, passed = new Set([id])): string[] {
  return blueprint.wires
    .filter((wire) => wire.from.node === id && !passed.has(wire.to.node))
    .flatMap(({ to }) => {
      passed.add(to.node);
      return standing.has(to.node) ? [to.node] : readersOf(blueprint, to.node, standing, passed);
    });
}

/**
 * A node fed by nothing that stands, standing beside what stands, where a
 * hand would have put it (`placingOf`), and on no other node.
 */
function besideWhatStands(own: Blueprint, id: string, standing: ReadonlySet<string>, kit: Kit): Blueprint {
  const shape = sceneOf(own, kit).nodes.find((node) => node.id === id)?.shape;
  if (!shape) return own;
  // A wire to a node that is not drawn is not drawn either.
  const scene = sceneOf({ ...own, nodes: own.nodes.filter((node) => node.id !== id) }, kit);
  const at = spotFor(scene, placingOf(own, id, standing, scene), shape);
  return { ...own, nodes: own.nodes.map((node) => (node.id === id ? { ...node, x: at.x, y: at.y } : node)) };
}

/**
 * The nodes a text written by hand names anew, standing where a hand would
 * have put them, where their lines do not say where, one at a time and never
 * on another node: first those fed by a node that stands, each as the bench
 * stands a step it puts in (`stood`) — written between two that stand, as a
 * filter put in a chain, it stood under what it feeds, its wire running back
 * into it, and stands now in a column of its own — then the rest, each
 * beside what stands (`besideWhatStands`). One fed by another named anew
 * stands once that one does, whichever the text writes first; and only what
 * stands is in the way, not a node still to stand where reading the text
 * left it. Nothing else moves, but to make room for a step written into a
 * chain: a node the text named before stands where it stood.
 */
export function placedAnew(blueprint: Blueprint, kit: Kit, anew: readonly string[], stood: StepStood): Blueprint {
  let laid = blueprint;
  for (let left = [...anew]; left.length > 0; ) {
    const waiting = new Set(left);
    const standing = new Set(laid.nodes.map((node) => node.id).filter((id) => !waiting.has(id)));
    const feedsOf = (id: string) => laid.wires.filter((wire) => wire.to.node === id && standing.has(wire.from.node));
    const id = left.find((each) => feedsOf(each).length > 0) ?? (left[0] as string);
    left = left.filter((each) => each !== id);
    // What stands and the node to stand, the rest still where reading the text left them, at the top left, in no one's way.
    const own = { ...laid, nodes: laid.nodes.filter((node) => standing.has(node.id) || node.id === id) };
    const feeds = feedsOf(id);
    const [first] = feeds;
    const placed = first ? stood(own, { id, feeds: feeds.map((wire) => wire.from), into: first.to.pin, readers: readersOf(laid, id, standing) }) : besideWhatStands(own, id, standing, kit);
    const at = new Map(placed.nodes.map((node) => [node.id, node]));
    laid = { ...laid, nodes: laid.nodes.map((node) => at.get(node.id) ?? node) };
  }
  return laid;
}
