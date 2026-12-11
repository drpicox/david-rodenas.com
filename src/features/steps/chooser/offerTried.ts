import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { Pending } from "../../../platform/blueprint/Pending";
import { resultOf } from "../said/resultOf";

/* What it works with, named through the run it tries an offer by, so that the core of the source stays as deep. */
type Blueprint = Parameters<typeof evaluateBlueprint>[0];
type Kit = Parameters<typeof evaluateBlueprint>[1];
type Evaluation = NonNullable<Parameters<typeof evaluateBlueprint>[3]>;

/** What an offer would do, tried before it is put in: what its step would give, or why it cannot come there; nothing, where that cannot be told yet. */
export type Tried = { readonly gives: string } | { readonly cannot: string } | null;

/** What an offer is tried on: nothing from a file, which is never fetched for what may never be chosen, and is waited for rather than failed on. */
const UNFETCHED = {
  read: (path: string): string => {
    throw new Pending(path);
  },
};

/**
 * What an offer would do put in after a step, tried before it is, so that
 * the list offers only what can come there: what its step would give —
 * keeps 10 of 19 years, 12 months, tn by year, 19 bars — or why it cannot
 * come: its own step failing on the rows it would be handed, a season's mean
 * where there is no month, or a step that answers now failing on what it
 * would then be handed, which would hold back every answer after it with
 * nothing said. Run on the blueprint as it last ran, so that only what the
 * offer reaches runs again; nothing, where it cannot be told yet, after a
 * step that cannot answer itself, or one waiting for a file.
 *
 * @param next the blueprint with the offer put in, handed on as it would be
 * @param node the step put in
 * @param nameOf a step by the name the list calls it by
 */
export function offerTried(next: Blueprint, kit: Kit, before: Evaluation, node: string, nameOf: (id: string) => string): Tried {
  const ran = evaluateBlueprint(next, kit, UNFETCHED, before);
  const own = ran.get(node);
  if (own?.state === "failed") return { cannot: own.message };
  for (const [id, was] of before) {
    const now = ran.get(id);
    if (was.state === "done" && now?.state === "failed") return { cannot: `${nameOf(id)} would then fail: ${now.message}` };
  }
  const kind = kit.kinds.get(next.nodes.find((each) => each.id === node)?.kind ?? "");
  return own?.state === "done" && kind ? { gives: resultOf(kind, own, { brief: true }) } : null;
}
