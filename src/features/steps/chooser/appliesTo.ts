import type { Blueprint, PinRef } from "../../../platform/blueprint/Blueprint";
import type { Kit } from "../../../platform/blueprint/kitOf";
import { withStepAfter } from "../../../platform/blueprint/edits/withStepAfter";

/** The step asked about, standing in for the one the reader has not added yet, by a name no text can give a node. */
const STANDING_IN = "\u0000new";

/**
 * The steps a new step of a kind would hand what it gives to, put in after
 * an output (`withStepAfter`): every one that read that output, where the
 * new step gives the same again, a filter a table for a table; none where it
 * gives something else, a picture or a figure, which is only set beside it.
 * Where two or more would, a list of steps asks before it hands it to them,
 * so that a chart and a number that read the same rows go on agreeing, and
 * then says which it applies to, each one a reader can take off.
 */
export function appliesTo(blueprint: Blueprint, kit: Kit, after: PinRef, kind: string): readonly string[] {
  return withStepAfter(blueprint, kit, after, { id: STANDING_IN, kind, x: 0, y: 0, values: {} })?.readers ?? [];
}
