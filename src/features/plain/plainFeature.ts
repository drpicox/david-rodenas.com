import type { Feature } from "../../platform/plugin/Feature";
import { plainWords } from "./plainWords";

/**
 * The blueprints in plain words, behind a flag of their own: where the
 * canvas says node, pin and wire — Unreal's words, a programmer's — the
 * frame's workbench says box, setting and answer, and calls each kind of
 * node by the plain title its own file gives it, Bar chart for Bars. A
 * flag a reader chooses, not a trial. The LCARS display keeps its own words.
 */
export const plainFeature: Feature = {
  name: "plain",
  flags: [{ name: "plain", description: "the blueprints in plain words: box, setting and answer, where the canvas says node, pin and wire" }],
  words: { plain: plainWords },
};
