import { freshId } from "../../platform/blueprint/freshId";
import { type AnswerAfter, answersAfter } from "./answersAfter";
import { appliesTo } from "./appliesTo";
import { type Chooser, chooserOf } from "./chooserOf";
import { knownAs } from "./knownAs";
import { type ValuesToChoose, valuesToChoose } from "./valuesToChoose";
import { withStepHandedTo } from "./withStepHandedTo";

/* What it works with, named through what it offers by rather than from the files that say them, so that the core of the source stays as deep. */
type Blueprint = Parameters<typeof chooserOf>[0];
type Kit = Parameters<typeof chooserOf>[1];
type Evaluation = Parameters<typeof chooserOf>[2];
type Suggestion = Chooser["change"][number];
type Literal = Suggestion["values"][string];

/** What can be put in after one step, and what putting one in would do, before anything is: what the chooser of a list of steps asks. */
export interface Choosing {
  /** The steps that read what it gives, which a step that changes the rows would hand them on to, by the names a reader knows them by. */
  readonly readers: readonly { readonly node: string; readonly name: string }[];
  /** What can come after it, in two groups (`chooserOf`), for the words typed, if any: after each thing it gives. */
  offers(words?: string): Chooser;
  /** The blueprint with an offer put in, handed on to the readers chosen, its values as written, and the step put in; nothing, where it no longer fits. */
  put(offer: Suggestion, readers: readonly string[], written?: Readonly<Record<string, Literal>>): { readonly blueprint: Blueprint; readonly node: string } | null;
  /** The values an offer asks a reader to choose, each with what the step would give for it; none, where it asks for none from a list. */
  values(offer: Suggestion, readers: readonly string[]): ValuesToChoose | null;
  /** What the board's figures would be with the offer put in so (`answersAfter`). */
  answers(offer: Suggestion, readers: readonly string[], written?: Readonly<Record<string, Literal>>): readonly AnswerAfter[];
}

/**
 * What can be put in after a step of a blueprint as it last ran, and what
 * each would do, worked out before it is put in: the offers in two groups,
 * after each thing the step gives; the steps a step that changes the rows
 * would hand them on to, which a reader is asked about where there are two
 * or more; the values a step asks for, each with what it would keep; and
 * what the board's answers would become. Putting one in is a blueprint
 * handed back, made one edit by whoever opened it.
 */
export function choosingAfter(blueprint: Blueprint, kit: Kit, evaluation: Evaluation, step: string, isOn?: (flag: string) => boolean): Choosing {
  const kind = kit.kinds.get(blueprint.nodes.find((each) => each.id === step)?.kind ?? "");
  const afters = (kind?.outputs ?? []).map((output) => ({ node: step, pin: output.name }));
  const offers = (words?: string): Chooser => {
    const each = afters.map((after) => chooserOf(blueprint, kit, evaluation, after, { ...(words !== undefined && { words }), ...(isOn && { isOn }) }));
    return { change: each.flatMap((chooser) => chooser.change), look: each.flatMap((chooser) => chooser.look) };
  };
  const reading = [...new Set(offers().change.flatMap((offer) => appliesTo(blueprint, kit, { node: step, pin: offer.from }, offer.kind)))];
  const put: Choosing["put"] = (offer, readers, written = {}) => {
    const node = { id: freshId(blueprint, offer.kind), kind: offer.kind, x: 0, y: 0, values: { ...offer.values, ...written } };
    const next = withStepHandedTo(blueprint, kit, { node: step, pin: offer.from }, node, readers, offer.into);
    if (!next) return null;
    return { blueprint: offer.also ? { ...next, wires: [...next.wires, { from: offer.also.from, to: { node: node.id, pin: offer.also.into } }] } : next, node: node.id };
  };
  return {
    readers: reading.map((node) => ({ node, name: knownAs(blueprint, kit, node) })),
    offers,
    put,
    values: (offer, readers) => {
      const made = put(offer, readers);
      return made && valuesToChoose(made.blueprint, kit, evaluation, made.node);
    },
    answers: (offer, readers, written) => {
      const made = put(offer, readers, written);
      return made ? answersAfter(blueprint, made.blueprint, kit, evaluation) : [];
    },
  };
}
