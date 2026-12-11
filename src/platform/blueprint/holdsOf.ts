import type { Blueprint, PlacedNode } from "./Blueprint";
import type { Evaluation } from "./Evaluation";
import type { Kit } from "./kitOf";
import { literalAs } from "./literalAs";
import { numberSaid } from "./numberSaid";
import { resolvedEditor } from "./resolvedEditor";
import { rowTestOf } from "./rowTestOf";

/** An input of a kind, as the kit holds it: named through the kit, so that what fills a sentence needs no more of a blueprint than a blueprint, a kit and a run. */
type Pin = NonNullable<ReturnType<Kit["kinds"]["get"]>>["inputs"][number];

/** A value as a reader reads it on a step: the name of a choice, the two ends of a stretch, a number as a picture says it, a yes by its label and a no by nothing, words on one line. */
function said(value: unknown, node: PlacedNode, pin: Pin, kit: Kit, results: Evaluation, read: (path: string) => string): string {
  if (typeof value === "boolean") return value ? pin.label : "";
  const editor = resolvedEditor(node, pin, kit, read, results);
  if (editor.kind === "choice") return editor.choices.find((choice) => choice.value === String(value))?.label ?? String(value);
  if (editor.kind === "span") return String(value).trim().split(/\s+/).join(" and ");
  if (typeof value === "number") return editor.kind === "number" && editor.show ? editor.show(value) : numberSaid(value);
  return String(value).replace(/\s+/g, " ").trim();
}

/**
 * What each input of a step holds, by its name, said as a reader reads it,
 * for the blanks of its kind's sentence (`sentenceOf`): Count the torrid
 * nights each year at Badalona - Museu, not at WU; Keep the rows where year
 * is between 2017 and 2021; with the fitted line from Each decade. Said once
 * the blueprint has run, since what a step was handed is what it holds, and
 * what it settled on itself, the column a trend runs along, is known only
 * then: before, and of a kind there is none of, nothing. Where a wire brings
 * what no hand writes — a table, a line — the step it comes from, by the
 * name it is called by. A value no run reads, a filter's where its test
 * asks for none, holds nothing.
 *
 * @param nameOf a step by the name the bench that asks calls it by, for the
 * step a table or a line comes from: the list of steps calls a trend by the
 * figure it works out, Each decade, and the canvas by its title
 * @param written whether what is written on the step, where no wire feeds
 * it, is said as written, as the next run will hand it: an edit said as it
 * is made, before the run it starts has read it
 */
export function holdsOf(node: PlacedNode, blueprint: Blueprint, kit: Kit, results: Evaluation, read: (path: string) => string, nameOf: (id: string) => string, written = false): Record<string, string> {
  const pins = kit.kinds.get(node.kind)?.inputs ?? [];
  const result = results.get(node.id);
  const wireInto = (pin: Pin) => blueprint.wires.find((each) => each.to.node === node.id && each.to.pin === pin.name);
  /** What an input is handed: as written, where asked to and nothing else feeds it; else as the last run handed it, or what the step settled on itself. */
  const valueOf = (pin: Pin): unknown => {
    const literal = node.values[pin.name];
    if (written && literal !== undefined && !wireInto(pin) && kit.types.get(pin.type)?.writable === true) return literalAs(pin.type, literal);
    return result?.state === "done" ? (result.inputs[pin.name] ?? result.settled[pin.name]) : undefined;
  };
  const unread = ({ editor }: Pin) => {
    const test = typeof editor === "object" && editor.kind === "values" ? pins.find((each) => each.name === editor.test) : undefined;
    return test !== undefined && rowTestOf(valueOf(test))?.asks === "nothing";
  };
  const heldBy = (pin: Pin): string => {
    const wire = wireInto(pin);
    if (wire && kit.types.get(pin.type)?.writable !== true) return nameOf(wire.from.node);
    const value = valueOf(pin);
    return value === undefined || unread(pin) ? "" : said(value, node, pin, kit, results, read);
  };
  return Object.fromEntries(pins.map((pin) => [pin.name, heldBy(pin)]));
}
