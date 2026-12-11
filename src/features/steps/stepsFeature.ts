import type { Feature } from "../../platform/plugin/Feature";
import { AnswersBench } from "./browser/AnswersBench";
import { StepsBench } from "./browser/StepsBench";

/**
 * The blueprints read as steps, in two ways to be tried of the going-over
 * David asked for, to make the blueprints trivial for anyone: the list of
 * every numbered step, each a sentence whose words can be changed, with
 * what it gives under it, beside the board; and the answers first, the
 * board leading, under every picture and number How is this made?, which
 * unfolds in place the few steps that make that answer, the same steps.
 * The canvas of nodes and wires is one press away from either. Each behind
 * a flag a reader chooses (`flags steps on`, `?steps=on`; `flags answers
 * on`, `?answers=on`), which no reader is put in until a trial says whether
 * to; the canvas stays what a page opens for everyone else, and all read
 * the same blueprints. It stands after the LCARS display among the
 * features, so that a reader who chose the display keeps it; and a reader
 * who chose both keeps the list, the first of the two.
 */
export const stepsFeature: Feature = {
  name: "steps",
  flags: [
    { name: "steps", description: "the blueprints as numbered steps: each a sentence whose words can be changed, with what it gives under it; the canvas of nodes and wires one press away" },
    { name: "answers", description: "the blueprints answer first: under every picture and number, How is this made? unfolds the steps that make it" },
  ],
  benches: { steps: (setting) => new StepsBench(setting), answers: (setting) => new AnswersBench(setting) },
};
