import type { Blueprint } from "../../platform/blueprint/Blueprint";
import type { Kit } from "../../platform/blueprint/kitOf";
import { withoutStep } from "../../platform/blueprint/edits/withoutStep";

/**
 * A step taken off one of the steps that read it: that one reads again what
 * the step was handed, and the rest go on reading the step — the chart of
 * One season on every year again, while the trend reads the years a filter
 * keeps. Mended as a step taken out mends the chain (`withoutStep`), through
 * the one input of the step whose feed fits the reader's: where none fits,
 * or two would, or the step is not read by it, it cannot be taken off, and
 * nothing says so.
 */
export function withoutReader(blueprint: Blueprint, kit: Kit, step: string, reader: string): Blueprint | null {
  const mended = withoutStep(blueprint, kit, step).wires;
  const read = blueprint.wires.filter((wire) => wire.from.node === step && wire.to.node === reader);
  const instead = read.map((wire) => mended.find((each) => each.to.node === reader && each.to.pin === wire.to.pin));
  if (read.length === 0 || instead.some((wire) => wire === undefined)) return null;
  return { ...blueprint, wires: blueprint.wires.map((wire) => (read.includes(wire) ? (instead[read.indexOf(wire)] ?? wire) : wire)) };
}
