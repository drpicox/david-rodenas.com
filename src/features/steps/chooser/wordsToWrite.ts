import type { Literal, NodeKind } from "../../../platform/blueprint/NodeKind";
import { sentenceOf } from "../../../platform/blueprint/sentences/sentenceOf";
import { sentenceTemplateOf } from "../../../platform/blueprint/sentences/sentenceTemplateOf";
import { sentenceText } from "../../../platform/blueprint/sentences/sentenceText";

/** What a step asks a reader to write before it can run: for which input, its sentence as far as it, and what may be written there. */
export interface WordsToWrite {
  readonly pin: string;
  readonly asks: string;
  readonly hint?: string;
}

/** Where the words stand in the sentence, as far as which it is said: nothing a kind's sentence or a value could hold. */
const HERE = "\u0000";

/**
 * The words a step offered asks a reader to write before it can run, which
 * no value it is offered with holds and which it cannot start from: a
 * formula, which a list of steps asks for before the step is put in, since
 * put in without it the step would fail and every answer after it be held
 * back. Asked by the step's sentence as far as them — Add a column called
 * result, worked out as — with what may be written there. None, where the
 * step asks for no words, does without them, or is offered with them.
 *
 * @param values what the step is offered with
 */
export function wordsToWrite(kind: NodeKind, types: Parameters<typeof sentenceTemplateOf>[1], values: Readonly<Record<string, Literal>>): WordsToWrite | null {
  const pin = kind.inputs.find((input) => input.initial === "" && input.optional !== true && typeof input.editor === "object" && input.editor.kind === "text" && values[input.name] === undefined);
  if (!pin) return null;
  const holds = Object.fromEntries(kind.inputs.map((input) => [input.name, input === pin ? HERE : String(values[input.name] ?? input.initial ?? "")]));
  const said = sentenceText(sentenceOf(sentenceTemplateOf(kind, types), holds));
  return { pin: pin.name, asks: said.slice(0, said.indexOf(HERE)).trim(), ...(pin.hint !== undefined && { hint: pin.hint }) };
}
