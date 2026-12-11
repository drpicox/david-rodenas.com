import type { Blueprint, PinRef } from "../../blueprint/Blueprint";
import type { Kit } from "../../blueprint/kitOf";
import { type NodeShape, nodeShapeOf } from "../../blueprint/layout/nodeShapeOf";
import { sceneOf } from "./sceneOf";
import { spotFor } from "./spotFor";

/** A step put in: what it is called, the outputs wired into it, the first first, the input that one goes into, and the nodes that read it now. */
interface Put {
  readonly id: string;
  readonly feeds: readonly PinRef[];
  readonly into: string;
  readonly readers: readonly string[];
}

/**
 * Whatever stands to the right of what a step follows, a column further
 * right, as far as makes room for the step in the column next to it and no
 * further: its readers, which would otherwise stand where it stands, or in
 * front of it, with its wires running back to them. Nothing moves where they
 * stand far enough already, or stand to the left, as a hand may put them.
 */
function roomMade(blueprint: Blueprint, kit: Kit, step: Put, shape: NodeShape): Blueprint {
  const scene = sceneOf(blueprint, kit);
  const feeds = scene.around(step.feeds.map((feed) => feed.node));
  if (!feeds) return blueprint;
  const right = feeds.x + feeds.width;
  const at = spotFor(scene, { after: step.feeds, into: step.into }, shape);
  // The gap the tidying leaves between two columns, which a step put a column to the right of what feeds it stands across.
  const across = at.x - right;
  const readers = step.readers.flatMap((id) => scene.around([id])?.x ?? []).filter((x) => x >= right);
  const shift = readers.length > 0 ? at.x + shape.width + across - Math.min(...readers) : 0;
  if (shift <= 0) return blueprint;
  return { ...blueprint, nodes: blueprint.nodes.map((node) => (node.x >= right ? { ...node, x: node.x + shift } : node)) };
}

/**
 * Where a step put in stands, as the data flows from left to right: a
 * column to the right of what it follows, level with it, where nothing else
 * stands. Put in the chain, between what it follows and what read that, it
 * would stand on its readers, or beyond them with its wires running back:
 * so whatever stands to the right of what it follows moves a column further
 * right first, and the step stands in the column so made. Set beside, read
 * by nothing, it stands where nothing else does, and nothing moves.
 */
export function placedAfter(blueprint: Blueprint, kit: Kit, step: Put): Blueprint {
  const node = blueprint.nodes.find((each) => each.id === step.id);
  if (!node) return blueprint;
  const shape = nodeShapeOf(kit.kinds.get(node.kind));
  const others = { ...blueprint, nodes: blueprint.nodes.filter((each) => each.id !== step.id) };
  const roomed = step.readers.length > 0 ? roomMade(others, kit, step, shape) : others;
  const at = spotFor(sceneOf(roomed, kit), { after: step.feeds, into: step.into }, shape);
  const stood = new Map(roomed.nodes.map((each) => [each.id, each]));
  return { ...blueprint, nodes: blueprint.nodes.map((each) => (each.id === step.id ? { ...each, x: at.x, y: at.y } : (stood.get(each.id) ?? each))) };
}
