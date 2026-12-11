import type { Blueprint } from "../../platform/blueprint/Blueprint";
import type { Kit } from "../../platform/blueprint/kitOf";
import { lineageOf } from "../../platform/blueprint/answers/lineageOf";
import { noAnswerOf } from "../../platform/blueprint/answers/noAnswerOf";
import { stepsOf } from "./stepsOf";

/**
 * The steps that stand on what makes an answer of the board and make none
 * themselves: each read straight after one of its steps, or after another
 * such, that changes no answer (`noAnswerOf`) — a summary put in after the
 * days counted, a filter put in with none of what read the days handed it,
 * and whatever comes after either. Where the steps are read only under the
 * answers they make, as the answers first read them, these would stand
 * nowhere, and a reader who put one in would see it go; under every answer
 * whose steps one is read straight after, it is found where it was put,
 * after the step it reads, which is read there too.
 */
export function looseEndsOf(blueprint: Blueprint, kit: Kit, answer: string): ReadonlySet<string> {
  const quiet = noAnswerOf(blueprint, kit);
  if (quiet.size === 0) return quiet;
  const steps = stepsOf(blueprint, kit);
  const made = lineageOf(blueprint, answer);
  const read = new Set(steps.filter((step) => made.has(step.node)).map((step) => step.node));
  const loose = new Set<string>();
  // In the order the data flows, each comes after what it reads: one pass finds those after a loose end too.
  for (const { node } of steps)
    if (quiet.has(node) && !read.has(node) && blueprint.wires.some((wire) => wire.to.node === node && read.has(wire.from.node))) {
      loose.add(node);
      read.add(node);
    }
  return loose;
}
