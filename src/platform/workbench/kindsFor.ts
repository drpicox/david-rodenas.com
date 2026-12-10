import { fits } from "../blueprint/fits";
import type { Kit } from "../blueprint/kitOf";
import type { NodeKind } from "../blueprint/NodeKind";

/** A kind of node the menu offers, and the pin a wire being dragged would go into, if one is. */
export interface Offer {
  readonly kind: NodeKind;
  readonly pin?: string;
}

/** What a wire being dragged carries, and from which end: dragged out of an output, it wants an input; out of an input, an output. */
export interface Dragged {
  readonly type: string;
  readonly side: "output" | "input";
}

/** The words of a text, split where a title is, at whatever is no letter nor figure: Barcelona's is barcelona and s; 1780, is 1780. */
const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** A word as typed, and what it is if it was typed in the plural: filters, filter; matches, match; cities, city. A short word that ends in s is no plural: yes, its. */
function formsOf(word: string): readonly string[] {
  if (word.length <= 3 || !word.endsWith("s")) return [word];
  return [word, word.slice(0, -1), ...(word.endsWith("es") ? [word.slice(0, -2)] : []), ...(word.endsWith("ies") ? [`${word.slice(0, -3)}y`] : [])];
}

/** What a kind is called — the words of its title and of its name, and those it is looked for by — and what its line says besides, its shelf and its summary. */
function calledOf(kind: NodeKind) {
  const names = [...wordsOf(kind.title), ...wordsOf(kind.name), ...(kind.words ?? [])];
  const line = `${names.join(" ")} ${kind.shelf} ${kind.summary}`.toLowerCase();
  return { names, line, said: wordsOf(line) };
}

/**
 * How surely a word typed means a kind: most where it is one of its names,
 * as typed or as the singular of a plural; less where one of them begins
 * with it, a word still being typed; least where only its line says it,
 * anywhere as typed, or the singular of a plural as a word of its own — so
 * bars is not the start of Barcelona. Nowhere, the kind is not what was
 * looked for.
 */
function weightOf({ names, line, said }: ReturnType<typeof calledOf>, word: string): number | undefined {
  const forms = formsOf(word);
  if (forms.some((form) => names.includes(form))) return 2;
  if (names.some((name) => name.startsWith(word))) return 1;
  if (line.includes(word) || forms.some((form) => said.includes(form))) return 0;
  return undefined;
}

/** The kind as the menu offers it: when a wire is being dragged, only if it could be wired into, with the pin it would go to. */
function offerOf(kit: Kit, kind: NodeKind, dragged?: Dragged): Offer | undefined {
  if (!dragged) return { kind };
  // A dial is turned by hand: nothing is wired into it.
  if (dragged.side === "output" && kind.role === "dial") return undefined;
  const pin = dragged.side === "output" ? kind.inputs.find((input) => fits(kit, dragged.type, input.type)) : kind.outputs.find((output) => fits(kit, output.type, dragged.type));
  return pin && { kind, pin: pin.name };
}

/**
 * The kinds of node the menu offers: those whose title, name, shelf, line or
 * own words hold every word typed, a word typed in the plural as the word;
 * and, when a wire is being dragged, only those it could be wired into, each
 * with the pin it would go to — so a wire pulled out into empty space asks
 * what comes next, and offers only what can. Those the words typed, between
 * them, name most surely come first: sea is Sea by month before Take the
 * season out, whose name only begins with it, and filter Keep rows before a
 * kind that only mentions filtering; and, among those named alike, the kit's
 * own order, which lists the kinds every blueprint has before a feature's.
 */
export function kindsFor(kit: Kit, query: string, dragged?: Dragged): Offer[] {
  const typed = wordsOf(query);
  return [...kit.kinds.values()]
    .flatMap((kind) => {
      const called = calledOf(kind);
      const weights = typed.map((word) => weightOf(called, word));
      const offer = weights.every((weight) => weight !== undefined) ? offerOf(kit, kind, dragged) : undefined;
      return offer ? [{ offer, weight: weights.reduce<number>((sum, weight) => sum + (weight ?? 0), 0) }] : [];
    })
    .sort((a, b) => b.weight - a.weight)
    .map(({ offer }) => offer);
}
