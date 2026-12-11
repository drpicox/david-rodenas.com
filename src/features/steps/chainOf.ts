import type { Blueprint } from "../../platform/blueprint/Blueprint";
import type { Kit } from "../../platform/blueprint/kitOf";
import { lineageOf } from "../../platform/blueprint/answers/lineageOf";
import { type Step, stepsOf } from "./stepsOf";

/** One link of an answer's chain: a step, or the steps folded in the middle of a long one, to be opened at a press. */
export type Link = Step | { readonly folded: readonly Step[] };

/** No more links than this are shown of one answer: a chain longer is folded in its middle. */
const MOST = 7;
/** Of a chain folded, the steps that stand before the fold, where its data comes from, and after it, where the answer is worked out. */
const ENDS = 3;

/**
 * The steps one answer of the board is made of: those it stands on
 * (`lineageOf`), as the whole list has them (`stepsOf`), in the order the
 * data flows — the change each decade, the days counted, the whole years
 * kept and the trend that works it out, and none of the bars beside it.
 * Longer than seven, its middle is folded, the three steps it starts from
 * and the three that end in the answer standing, so that a long blueprint,
 * where a correlation stands on nine steps, is not read whole to read one
 * answer.
 *
 * @param besides steps read with the answer's own, each in its place in the flow, though the answer does not stand on them: those that stand on its steps and make no answer (`looseEndsOf`), where its steps are the only place a step is read
 */
export function chainOf(blueprint: Blueprint, kit: Kit, answer: string, besides: ReadonlySet<string> = new Set()): readonly Link[] {
  const lineage = lineageOf(blueprint, answer);
  const steps = stepsOf(blueprint, kit).filter((step) => lineage.has(step.node) || besides.has(step.node));
  if (steps.length <= MOST) return steps;
  return [...steps.slice(0, ENDS), { folded: steps.slice(ENDS, -ENDS) }, ...steps.slice(-ENDS)];
}
