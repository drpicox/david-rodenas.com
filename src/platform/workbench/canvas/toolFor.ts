import type { Blueprint, Wire } from "../../blueprint/Blueprint";
import { marqueeTool } from "./marqueeTool";
import { moveTool } from "./moveTool";
import { panTool } from "./panTool";
import type { Scene } from "./sceneOf";
import type { Hand, Tool } from "./Tool";

/** A press on the canvas, as a hand made it: what it came down on — a node, by its id; a wire, by the input it goes into; or nothing — whether Shift was held, where it came down on the screen and on the blueprint, and where the view looked from then. */
export interface Press {
  readonly on: { readonly node: string } | { readonly wire: { readonly node: string; readonly pin: string } } | null;
  readonly shift: boolean;
  readonly screen: Hand["screen"];
  readonly world: Hand["world"];
  readonly look: Hand["screen"];
}

/** What stands on the canvas as a press comes down: the blueprint, where its nodes stand, and what is chosen in it. */
export interface Standing {
  readonly blueprint: Blueprint;
  readonly scene: Scene;
  readonly chosen: ReadonlySet<string>;
}

/** What a press begins: the gesture it starts, if it starts one, and what is chosen as it comes down, the nodes and the wire, which is never both. */
export interface Begun {
  readonly tool: Tool | null;
  readonly chosen: readonly string[];
  readonly wire: Wire | null;
}

/**
 * What a press on the canvas begins, as every drawing program has it. On a
 * node, the nodes chosen are dragged: that one alone where it was not
 * chosen, all of them where it was; with Shift, it is added to them, or
 * taken out of them, and what is chosen then is dragged. On a wire, the wire
 * is chosen, in place of the nodes, and nothing is dragged. On nothing, the
 * view is moved about, or, with Shift, a rectangle is drawn that takes in
 * what it touches. A wire chosen is let go of at any press but one on a
 * wire.
 */
export function toolFor(press: Press, { blueprint, scene, chosen }: Standing): Begun {
  const { on } = press;
  if (on && "node" in on) {
    const choice = press.shift || chosen.has(on.node) ? new Set(chosen) : new Set<string>();
    if (press.shift && chosen.has(on.node)) choice.delete(on.node);
    else choice.add(on.node);
    const ids = [...choice];
    return { tool: moveTool({ world: press.world, ids, before: blueprint }), chosen: ids, wire: null };
  }
  if (on) {
    const wire = blueprint.wires.find(({ to }) => to.node === on.wire.node && to.pin === on.wire.pin) ?? null;
    return { tool: null, chosen: [], wire };
  }
  const tool = press.shift ? marqueeTool({ world: press.world, chosen }, scene.within) : panTool({ screen: press.screen, look: press.look });
  return { tool, chosen: [...chosen], wire: null };
}
