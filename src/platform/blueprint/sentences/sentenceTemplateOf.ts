import { handedInputOf } from "./handedInputOf";
import type { InputPin, NodeKind } from "../NodeKind";
import type { PinType } from "../PinType";

/** Whether a yes or no: said by its label where it is yes, and by nothing where it is no. */
const yesOrNo = (pin: InputPin) => pin.type === "flag";

/** An input as a sentence of a kind's own making says it: by its label, and its blank; a yes or no, whose blank holds its label, by its blank alone. */
const namedBy = (pin: InputPin) => (pin.label === "" || yesOrNo(pin) ? `{${pin.name}}` : `${pin.label} {${pin.name}}`);

/** Whether an input is said only where it holds something: what the kind does without, and a yes or no, which holds nothing where it is no. */
const spared = (pin: InputPin) => pin.optional === true || yesOrNo(pin);

/**
 * The sentence a kind of step is said by: the one its owner wrote for it;
 * or, where there is none, its title and what a reader sets on it, each
 * input by its label with a blank — what it has to be given first, then
 * what it does without, and a yes or no, in brackets, said only where it
 * holds something. The table the step before hands it goes unsaid, as it
 * does in every sentence of a step; where it has to be handed two, both
 * are named.
 */
export function sentenceTemplateOf(kind: NodeKind, types: ReadonlyMap<string, PinType>): string {
  if (kind.sentence !== undefined) return kind.sentence;
  const handed = handedInputOf(kind, types);
  const set = kind.inputs.filter((pin) => pin !== handed);
  const given = set.filter((pin) => !spared(pin)).map(namedBy);
  const left = set.filter(spared).map(namedBy);
  return [kind.title, ...given.map((words, at) => `${at === 0 ? ":" : ","} ${words}`), ...left.map((words, at) => `[${given.length === 0 && at === 0 ? ":" : ","} ${words}]`)].join("");
}
