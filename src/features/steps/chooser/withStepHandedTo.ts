import type { Blueprint, PinRef, PlacedNode } from "../../../platform/blueprint/Blueprint";
import type { Kit } from "../../../platform/blueprint/kitOf";
import { withStepAfter } from "../../../platform/blueprint/edits/withStepAfter";

/**
 * A step put in after an output, as a step goes into the chain
 * (`withStepAfter`), but handed on only to the steps a reader chose of those
 * that read the output: a filter after the years of One season read by the
 * trend and not by the chart leaves the chart on every year. Each step not
 * chosen goes on reading what it read; with none chosen, the step stands
 * beside, read by nothing. Nothing, where the step cannot follow the output.
 */
export function withStepHandedTo(blueprint: Blueprint, kit: Kit, after: PinRef, node: PlacedNode, readers: readonly string[], into?: string): Blueprint | null {
  const put = withStepAfter(blueprint, kit, after, node, into);
  if (!put) return null;
  const left = new Set(put.readers.filter((reader) => !readers.includes(reader)));
  return { ...put.blueprint, wires: put.blueprint.wires.map((wire) => (wire.from.node === node.id && left.has(wire.to.node) ? { from: after, to: wire.to } : wire)) };
}
