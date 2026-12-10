import type { Blueprint, Wire } from "../blueprint/Blueprint";
import type { Kit } from "../blueprint/kitOf";
import { type NodeShape, nodeShapeOf, type Point } from "../blueprint/nodeShapeOf";
import type { Box } from "./Camera";

/** A node as it stands on the canvas: its box, in the blueprint's own units, and where its pins are inside it. */
export interface Standing {
  readonly id: string;
  readonly box: Box;
  readonly shape: NodeShape;
}

/** A wire as it is drawn: from the pin of the output to the pin of the input, in the colour of the type the output gives. */
export interface WireDrawn {
  readonly wire: Wire;
  readonly from: Point;
  readonly to: Point;
  readonly type: string;
}

/** Where everything of a blueprint stands on the canvas, worked out once for whatever asks: the drawing, a hand's press, a rectangle, a node being placed, the view. */
export interface Scene {
  /** Every node, in the blueprint's order. */
  readonly nodes: readonly Standing[];
  /** Every wire whose two pins are there to draw it between. */
  readonly wires: readonly WireDrawn[];
  /** The rectangle every node stands in; nothing, for a blueprint with no nodes. */
  readonly bounds: Box | null;
  /** Where a pin is drawn; nothing, for a node that is not there, or a pin it does not have. */
  pin(node: string, pin: string, side: "input" | "output"): Point | null;
  /** The rectangle some nodes stand in; nothing, if none of them is there. */
  around(ids: Iterable<string>): Box | null;
  /** The nodes a rectangle meets, each by its own size. */
  within(rectangle: Box): string[];
  /** The inputs of a node a wire goes into. */
  wiredInto(id: string): ReadonlySet<string>;
  /** The outputs of a node a wire comes out of. */
  wiredOutOf(id: string): ReadonlySet<string>;
}

/** The rectangle some boxes stand in, or nothing for none. */
function boundsOf(boxes: readonly Box[]): Box | null {
  if (boxes.length === 0) return null;
  const left = Math.min(...boxes.map((box) => box.x));
  const top = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * Where everything of a blueprint stands on the canvas: each node's box, as
 * big as its kind draws it, each pin's point, each wire's two ends and what it
 * carries. Worked out once for each blueprint, so that what draws a wire, what
 * finds the pin a wire is let go on, what a rectangle takes in, where a node
 * added stands and what the view moves to all agree, a dial narrower than the
 * rest for every one of them.
 */
export function sceneOf(blueprint: Blueprint, kit: Kit): Scene {
  const nodes = blueprint.nodes.map((node): Standing => {
    const shape = nodeShapeOf(kit.kinds.get(node.kind));
    return { id: node.id, box: { x: node.x, y: node.y, width: shape.width, height: shape.height }, shape };
  });
  const byId = new Map(nodes.map((standing) => [standing.id, standing]));
  const pin = (node: string, name: string, side: "input" | "output"): Point | null => {
    const standing = byId.get(node);
    const at = standing?.shape[side === "input" ? "inputs" : "outputs"].get(name);
    return standing && at ? { x: standing.box.x + at.x, y: standing.box.y + at.y } : null;
  };
  const typeOut = (node: string, name: string) => kit.kinds.get(blueprint.nodes.find((each) => each.id === node)?.kind ?? "")?.outputs.find((output) => output.name === name)?.type ?? "value";
  const wires = blueprint.wires.flatMap((wire): WireDrawn[] => {
    const [from, to] = [pin(wire.from.node, wire.from.pin, "output"), pin(wire.to.node, wire.to.pin, "input")];
    return from && to ? [{ wire, from, to, type: typeOut(wire.from.node, wire.from.pin) }] : [];
  });
  const pinsWired = (id: string, end: "from" | "to") => new Set(blueprint.wires.filter((wire) => wire[end].node === id).map((wire) => wire[end].pin));
  return {
    nodes,
    wires,
    bounds: boundsOf(nodes.map(({ box }) => box)),
    pin,
    around: (ids) => boundsOf([...ids].flatMap((id) => byId.get(id)?.box ?? [])),
    within: (rectangle) => nodes.filter(({ box }) => box.x < rectangle.x + rectangle.width && box.x + box.width > rectangle.x && box.y < rectangle.y + rectangle.height && box.y + box.height > rectangle.y).map(({ id }) => id),
    wiredInto: (id) => pinsWired(id, "to"),
    wiredOutOf: (id) => pinsWired(id, "from"),
  };
}
