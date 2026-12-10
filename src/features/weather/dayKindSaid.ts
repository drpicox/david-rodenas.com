import type { WeatherPreset } from "./weatherPresets";
import { weatherVariables } from "./weatherVariables";

/**
 * What a kind of day is, in words: what is measured each day, and where it
 * has to stand — the daily minimum at least 25 °C, for a torrid night —
 * where the threshold is moved to, where it is.
 */
export function dayKindSaid(preset: WeatherPreset, threshold = preset.threshold): string {
  const { name, unit } = weatherVariables[preset.variable];
  return `the ${name} ${preset.atLeast ? "at least" : "below"} ${threshold} ${unit}`;
}
