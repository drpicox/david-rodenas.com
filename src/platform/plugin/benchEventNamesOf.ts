import { eventName } from "../analytics/eventName";
import { BENCH_EVENTS } from "./BENCH_EVENTS";
import type { Feature } from "./Feature";

/**
 * The names an event at a bench is counted under, for a reader: under the
 * blueprints' own, for every reader, which says how often it happens at all,
 * before and after the benches change; and again under the side they were
 * drawn of each trial of a bench they are in, which sets one bench against
 * another for readers alike — `steps-on-blueprint-dial`. A trial that
 * changes no bench is not named: it would say nothing of the blueprints.
 * Anything but an event of the list (`BENCH_EVENTS`), or the waking of the
 * canvas or of a bench a feature brings, is counted under no name, so that
 * none can carry a title, a word typed, a station or an id.
 */
export function benchEventNamesOf(features: readonly Feature[], trials: readonly { readonly name: string; readonly on: boolean }[]): (what: string) => readonly string[] {
  const benches = new Set(features.flatMap((feature) => Object.keys(feature.benches ?? {})));
  const counted = new Set<string>([...BENCH_EVENTS, "woke-canvas", ...[...benches].map((flag) => `woke-${flag}`)]);
  const sides = trials.filter((trial) => benches.has(trial.name)).map((trial) => `${trial.name}-${trial.on ? "on" : "off"}`);
  return (what) => (counted.has(what) ? [eventName("blueprint", what), ...sides.map((side) => eventName(side, "blueprint", what))] : []);
}
