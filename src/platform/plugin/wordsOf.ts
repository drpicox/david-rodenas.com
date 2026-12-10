import type { Feature } from "./Feature";
import type { Vocabulary } from "./Vocabulary";

/**
 * The words the frame's workbench says the parts of a blueprint in, when
 * they are not its own: the ones a feature brings behind a flag that is on
 * — the first installed, where two are asked for at once. None, and the
 * workbench says node, pin and wire.
 */
export function wordsOf(features: readonly Feature[], isOn: (flag: string) => boolean): Vocabulary | undefined {
  return features.flatMap((feature) => Object.entries(feature.words ?? {})).find(([flag]) => isOn(flag))?.[1];
}
