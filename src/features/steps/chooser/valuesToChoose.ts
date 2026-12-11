import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { resolvedEditor } from "../../../platform/blueprint/run/resolvedEditor";
import { sentenceText } from "../../../platform/blueprint/sentences/sentenceText";
import { choicePreview } from "./choicePreview";
import { stepSaidOf } from "../said/stepSaidOf";

/* What it works with, named through the run it works a step out by, so that the core of the source stays as deep. */
type Blueprint = Parameters<typeof evaluateBlueprint>[0];
type Kit = Parameters<typeof evaluateBlueprint>[1];
type Evaluation = NonNullable<Parameters<typeof evaluateBlueprint>[3]>;
type SentencePart = Parameters<typeof sentenceText>[0][number];

/** The values a step asks a reader to choose: for which input, the step's sentence as far as it, and each value with what the step would give for it. */
export interface ValuesToChoose {
  readonly pin: string;
  readonly asks: string;
  readonly choices: readonly { readonly value: string; readonly label: string; readonly gives?: string }[];
}

/** What a step not yet put in reads: nothing from a file, which is never fetched for what may never be chosen. */
const unfetched = (path: string): string => {
  throw new Error(`${path} is not fetched for a step not yet put in`);
};

/** A sentence's parts as far as a blank, a part in brackets it stands in among them: Keep the rows where year is at least. */
function asFarAs(parts: readonly SentencePart[], blank: string): SentencePart[] {
  const before: SentencePart[] = [];
  for (const part of parts) {
    const inner = "run" in part ? part.run : [part];
    const at = inner.findIndex((each) => "blank" in each && each.blank === blank);
    if (at >= 0) return [...before, ...inner.slice(0, at)];
    before.push(part);
  }
  return before;
}

/**
 * The values a step just put in asks a reader to choose from, before they
 * have chosen: a filter's years, each with what it would keep (2015: keeps
 * 11 of 19 years), where the list a hand would write it with is one of the
 * values its column holds, as the step's own box would offer them. The step
 * runs as it would once put in, on what it is handed (`choicePreview`), and
 * nothing is fetched. None, where the value is not chosen from such a list:
 * a test that asks for none, a column of too many values, a step that asks
 * for no value of its rows.
 *
 * @param blueprint the blueprint with the step put in, its value as it was offered
 * @param before the run of the blueprint as it stands, which the step's own run is worked out on
 */
export function valuesToChoose(blueprint: Blueprint, kit: Kit, before: Evaluation, node: string): ValuesToChoose | null {
  const placed = blueprint.nodes.find((each) => each.id === node);
  const kind = placed && kit.kinds.get(placed.kind);
  const pin = kind?.inputs.find((input) => placed?.values[input.name] !== undefined && typeof input.editor === "object" && input.editor.kind === "values");
  if (!placed || !kind || !pin) return null;
  const ran = evaluateBlueprint(blueprint, kit, { read: unfetched }, before);
  const editor = resolvedEditor(placed, pin, kit, unfetched, ran);
  const result = ran.get(node);
  if (editor.kind !== "choice" || result?.state !== "done") return null;
  const gives = choicePreview(kind, result.inputs, pin.name, editor.choices.map((choice) => choice.value));
  const { parts } = stepSaidOf({ node, shown: [] }, blueprint, kit, ran, unfetched, new Map());
  return {
    pin: pin.name,
    asks: sentenceText(asFarAs(parts, pin.name)).trim(),
    choices: editor.choices.map((choice) => ({ value: choice.value, label: choice.label, ...(gives.has(choice.value) && { gives: gives.get(choice.value) }) })),
  };
}
