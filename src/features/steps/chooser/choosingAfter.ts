import { freshId } from "../../../platform/blueprint/edits/freshId";
import { type AnswerAfter, answersAfter } from "./answersAfter";
import { appliesTo } from "./appliesTo";
import { type Chooser, chooserOf } from "./chooserOf";
import { knownAs } from "../said/knownAs";
import { offerTried, type Tried } from "./offerTried";
import { type ValuesToChoose, valuesToChoose } from "./valuesToChoose";
import { withStepHandedTo } from "./withStepHandedTo";
import { type WordsToWrite, wordsToWrite } from "./wordsToWrite";

/* What it works with, named through what it offers by rather than from the files that say them, so that the core of the source stays as deep. */
type Blueprint = Parameters<typeof chooserOf>[0];
type Kit = Parameters<typeof chooserOf>[1];
type Evaluation = Parameters<typeof chooserOf>[2];
type Suggestion = Chooser["change"][number];
type Literal = Suggestion["values"][string];

/** An offer as tried before it is put in: what its step would give, where that was told and no value of a list is still to be chosen; and the words it asks to be written first, where it asks for any. */
type TriedOffer = Suggestion & { readonly gives?: string; readonly writes?: WordsToWrite };

/** What can come after a step, tried: in two groups, and, apart, what cannot come there, each with why. */
interface Offers {
  readonly change: readonly TriedOffer[];
  readonly look: readonly TriedOffer[];
  readonly refused: readonly { readonly label: string; readonly cannot: string }[];
}

/** What trying the offers may take as a chooser opens and as words are typed: past this, the rest are offered untried, and each is tried only as it is put in. */
const BUDGET = 100;

/** What can be put in after one step, and what putting one in would do, before anything is: what the chooser of a list of steps asks. */
export interface Choosing {
  /** The steps that read what it gives, which a step that changes the rows would hand them on to, by the names a reader knows them by. */
  readonly readers: readonly { readonly node: string; readonly name: string }[];
  /** What can come after it, in two groups (`chooserOf`), for the words typed, if any: after each thing it gives, tried as handed on to the readers chosen, every one where none are said. */
  offers(words?: string, readers?: readonly string[]): Offers;
  /** What an offer would do put in so (`offerTried`), whatever the time it takes. */
  tried(offer: Suggestion, readers: readonly string[], written?: Readonly<Record<string, Literal>>): Tried;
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
 * after each thing the step gives, each tried, so that what could not come
 * there is not offered, and what can says what it would give; the steps a
 * step that changes the rows would hand them on to, which a reader is asked
 * about where there are two or more; the words a step asks to be written
 * before it can run; the values a step asks for, each with what it would
 * keep; and what the board's answers would become. Putting one in is a
 * blueprint handed back, made one edit by whoever opened it.
 *
 * @param now the time, for the budget trying the offers keeps to
 */
export function choosingAfter(blueprint: Blueprint, kit: Kit, evaluation: Evaluation, step: string, isOn?: (flag: string) => boolean, now: () => number = () => performance.now()): Choosing {
  const kind = kit.kinds.get(blueprint.nodes.find((each) => each.id === step)?.kind ?? "");
  const afters = (kind?.outputs ?? []).map((output) => ({ node: step, pin: output.name }));
  const listed = (words?: string): Chooser => {
    const each = afters.map((after) => chooserOf(blueprint, kit, evaluation, after, { ...(words !== undefined && { words }), ...(isOn && { isOn }) }));
    return { change: each.flatMap((chooser) => chooser.change), look: each.flatMap((chooser) => chooser.look) };
  };
  const reading = [...new Set(listed().change.flatMap((offer) => appliesTo(blueprint, kit, { node: step, pin: offer.from }, offer.kind)))];
  const nameOf = (node: string) => knownAs(blueprint, kit, node);
  const put: Choosing["put"] = (offer, readers, written = {}) => {
    const node = { id: freshId(blueprint, offer.kind), kind: offer.kind, x: 0, y: 0, values: { ...offer.values, ...written } };
    const next = withStepHandedTo(blueprint, kit, { node: step, pin: offer.from }, node, readers, offer.into);
    if (!next) return null;
    return { blueprint: offer.also ? { ...next, wires: [...next.wires, { from: offer.also.from, to: { node: node.id, pin: offer.also.into } }] } : next, node: node.id };
  };
  const tried: Choosing["tried"] = (offer, readers, written) => {
    const made = put(offer, readers, written);
    return made && offerTried(made.blueprint, kit, evaluation, made.node, nameOf);
  };
  // Each offer is tried once for each choice of readers, as long as it is open; what the budget left untried stays so.
  const known = new Map<string, Tried | undefined>();
  let spent = 0;
  const triedWithin = (offer: Suggestion, readers: readonly string[]): Tried | undefined => {
    const key = [offer.kind, offer.from, offer.label, ...readers].join("\u0000");
    if (!known.has(key) && spent <= BUDGET) {
      const start = now();
      known.set(key, tried(offer, readers));
      spent += now() - start;
    }
    return known.get(key);
  };
  const asksValue = (offer: Suggestion) => kit.kinds.get(offer.kind)?.inputs.some((input) => offer.values[input.name] !== undefined && typeof input.editor === "object" && input.editor.kind === "values") === true;
  const offers: Choosing["offers"] = (words, readers = reading) => {
    const { change, look } = listed(words);
    const refused: { label: string; cannot: string }[] = [];
    const sorted = (group: readonly Suggestion[]) =>
      group.flatMap((offer): TriedOffer[] => {
        const offered = kit.kinds.get(offer.kind);
        const writes = offered && wordsToWrite(offered, kit.types, offer.values);
        // Words still to be written are asked for before the step is put in, which it could not run without.
        if (writes) return [{ ...offer, writes }];
        const result = triedWithin(offer, readers);
        if (result && "cannot" in result) {
          refused.push({ label: offer.label, cannot: result.cannot });
          return [];
        }
        return [result && !asksValue(offer) ? { ...offer, gives: result.gives } : offer];
      });
    return { change: sorted(change), look: sorted(look), refused };
  };
  return {
    readers: reading.map((node) => ({ node, name: nameOf(node) })),
    offers,
    tried,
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
