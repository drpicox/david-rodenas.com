import type { InputPin, NodeKind } from "./NodeKind";
import type { PinType } from "./PinType";

/** An input as a sentence of a kind's own making says it: by its label, and its blank. */
const namedBy = (pin: InputPin) => (pin.label === "" ? `{${pin.name}}` : `${pin.label} {${pin.name}}`);

/**
 * The sentence a kind of step is said by: the one its owner wrote for it;
 * or, where there is none, its title and what a reader sets on it, each
 * input by its label with a blank — what it has to be given first, then
 * what it does without, in brackets, said only where it holds something.
 * Its first input, where no hand writes it, is the table the step before
 * hands it, and goes unsaid, as it does in every sentence of a step.
 */
export function sentenceTemplateOf(kind: NodeKind, types: ReadonlyMap<string, PinType>): string {
  if (kind.sentence !== undefined) return kind.sentence;
  const set = kind.inputs.filter((pin, at) => at > 0 || types.get(pin.type)?.writable === true);
  const given = set.filter((pin) => pin.optional !== true).map(namedBy);
  const spared = set.filter((pin) => pin.optional === true).map(namedBy);
  return [kind.title, ...given.map((words, at) => `${at === 0 ? ":" : ","} ${words}`), ...spared.map((words, at) => `[${given.length === 0 && at === 0 ? ":" : ","} ${words}]`)].join("");
}
