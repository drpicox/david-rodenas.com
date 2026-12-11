import type { Blueprint, Wire } from "../../blueprint/Blueprint";
import type { Kit } from "../../blueprint/kitOf";
import { type NodeShape, nodeShapeOf, type Point } from "../../blueprint/layout/nodeShapeOf";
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

/** A pin as its node's kind has it: the label the canvas shows, what flows along it, and, for an input whose kind says, how one is written. */
export interface PinDeclared {
  readonly label: string;
  readonly type: string;
  readonly hint?: string;
}

/** Where everything of a blueprint stands on the canvas, and what it is called there, worked out once for whatever asks: the drawing, a hand's press, a rectangle, a node being placed, the view, and what the line says. */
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
  /** What a node is called on the canvas: its own title, or else its kind's; one that is not there, by its name. */
  title(id: string): string;
  /** A pin as its node's kind has it; nothing, for a node that is not there or a pin its kind does not have. */
  declared(node: string, pin: string, side: "input" | "output"): PinDeclared | null;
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
 * carries; and what each node and each pin is called there. Worked out once
 * for each blueprint, so that what draws a wire, what finds the pin a wire is
 * let go on, what a rectangle takes in, where a node added stands and what
 * the view moves to all agree, a dial narrower than the rest for every one of
 * them; and so that what is said of a node or a pin names it as the canvas
 * does, a pin by its label, where a dial pointed at on the board named the
 * inputs it turns by their names.
 */
export function sceneOf(blueprint: Blueprint, kit: Kit): Scene {
  const placed = new Map(blueprint.nodes.map((node) => [node.id, node]));
  const kindOf = (id: string) => kit.kinds.get(placed.get(id)?.kind ?? "");
  const declared = (node: string, name: string, side: "input" | "output"): PinDeclared | null => {
    const kind = kindOf(node);
    const pin = (side === "input" ? kind?.inputs : kind?.outputs)?.find((each) => each.name === name);
    if (!pin) return null;
    const hint = "hint" in pin ? pin.hint : undefined;
    return { label: pin.label || pin.name, type: pin.type, ...(hint && { hint }) };
  };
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
  const wires = blueprint.wires.flatMap((wire): WireDrawn[] => {
    const [from, to] = [pin(wire.from.node, wire.from.pin, "output"), pin(wire.to.node, wire.to.pin, "input")];
    return from && to ? [{ wire, from, to, type: declared(wire.from.node, wire.from.pin, "output")?.type ?? "value" }] : [];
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
    title: (id) => placed.get(id)?.title ?? kindOf(id)?.title ?? placed.get(id)?.kind ?? id,
    declared,
  };
}
