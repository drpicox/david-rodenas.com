import type { Feature } from "../../platform/plugin/Feature";
import { StepsBench } from "./browser/StepsBench";

/**
 * The blueprints as a list of numbered steps, each a sentence whose words
 * can be changed, with what it gives under it, and the canvas of nodes and
 * wires one press away: a trial of the going-over David asked for, to make
 * the blueprints trivial for anyone, and the one built first; one answer's
 * steps alone, its second arm, are to read the same steps. Behind a flag a
 * reader chooses (`flags steps on`, or `?steps=on`), which no reader is put
 * in until the trial says whether to; the canvas stays what a page opens
 * for everyone else, and both read the same blueprints. It stands after the
 * LCARS display among the features, so that a reader who chose the display
 * keeps it.
 */
export const stepsFeature: Feature = {
  name: "steps",
  flags: [{ name: "steps", description: "the blueprints as numbered steps: each a sentence whose words can be changed, with what it gives under it; the canvas of nodes and wires one press away" }],
  benches: { steps: (setting) => new StepsBench(setting) },
};
