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

/** A word as typed, in the plural or not: filters looks for what filter does. */
const rootOf = (word: string) => (word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word);

/** The words a kind is called by: those of its title and of its name, and those it is looked for by. */
const namesOf = (kind: NodeKind) => [...kind.title.toLowerCase().split(/[^\p{L}\p{N}]+/u), ...kind.name.split("-"), ...(kind.words ?? [])];

/**
 * The kinds of node the menu offers: those whose title, name, shelf, line or
 * own words have every word typed, a word typed in the plural as the word;
 * and, when a wire is being dragged, only those it could be wired into, each
 * with the pin it would go to — so a wire pulled out into empty space asks
 * what comes next, and offers only what can. Those whose names begin with
 * every word typed come first, so that filter finds Keep rows before a kind
 * that only mentions filtering; and, among those found alike, the kit's own
 * order, which lists the kinds every blueprint has before a feature's.
 */
export function kindsFor(kit: Kit, query: string, dragged?: Dragged): Offer[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean).map(rootOf);
  const offers = [...kit.kinds.values()].flatMap((kind): Offer[] => {
    const text = `${kind.title} ${kind.name} ${kind.shelf} ${kind.summary} ${kind.words?.join(" ") ?? ""}`.toLowerCase();
    if (!words.every((word) => text.includes(word))) return [];
    if (!dragged) return [{ kind }];
    // A dial is turned by hand: nothing is wired into it.
    if (dragged.side === "output" && kind.role === "dial") return [];
    const pin = dragged.side === "output" ? kind.inputs.find((input) => fits(kit, dragged.type, input.type)) : kind.outputs.find((output) => fits(kit, output.type, dragged.type));
    return pin ? [{ kind, pin: pin.name }] : [];
  });
  const calledBy = (offer: Offer) => words.length > 0 && words.every((word) => namesOf(offer.kind).some((name) => name.startsWith(word)));
  return [...offers.filter(calledBy), ...offers.filter((offer) => !calledBy(offer))];
}
