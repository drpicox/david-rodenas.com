import type { Blueprint, PlacedNode } from "../Blueprint";
import type { Evaluation } from "../Evaluation";
import type { Kit } from "../kitOf";
import { literalAs } from "../run/literalAs";
import type { Literal } from "../NodeKind";
import { numberSaid } from "../numberSaid";
import { type Resolved, resolvedEditor } from "../run/resolvedEditor";
import { rowTestOf } from "../tables/rowTestOf";

/** An input of a kind, as the kit holds it: named through the kit, so that what fills a sentence needs no more of a blueprint than a blueprint, a kit and a run. */
type Pin = NonNullable<ReturnType<Kit["kinds"]["get"]>>["inputs"][number];

/**
 * The two ends of a stretch, as the step shows them: an end not written
 * stands at the last of the values it is chosen from, which keeps the same
 * rows — from 2015, to the last year there is — and of more than two, the
 * two the filter reads.
 */
function endsSaid(value: unknown, { choices }: Extract<Resolved, { kind: "span" }>): string {
  const [from, to] = String(value).trim().split(/[\s,]+/).filter(Boolean);
  if (from === undefined) return "";
  const label = (end: string) => choices.find((choice) => choice.value === end)?.label ?? end;
  return `${label(from)} and ${label(to ?? choices.at(-1)?.value ?? from)}`;
}

/** A value as a reader reads it on a step: the name of a choice, the two ends of a stretch, a number as a picture says it, a yes by its label and a no by nothing, words on one line. */
function said(value: unknown, node: PlacedNode, pin: Pin, kit: Kit, results: Evaluation, read: (path: string) => string): string {
  if (typeof value === "boolean") return value ? pin.label : "";
  const editor = resolvedEditor(node, pin, kit, read, results);
  if (editor.kind === "choice") return editor.choices.find((choice) => choice.value === String(value))?.label ?? String(value);
  if (editor.kind === "span") return endsSaid(value, editor);
  if (typeof value === "number") return editor.kind === "number" && editor.show ? editor.show(value) : numberSaid(value);
  return String(value).replace(/\s+/g, " ").trim();
}

/**
 * A step's last run as an edit writes it: handed what the edit writes, as
 * each input takes it, and settled on it, where it settled on that input
 * itself — a filter, on the column it is put to now — so that its values are
 * said as what is written asks for them: a filter's, as the test it is put
 * to now. As it was, where it never ran to an answer, which says nothing of
 * how its values are written.
 */
function asWritten(results: Evaluation, id: string, pins: readonly Pin[], writes: ReadonlyMap<string, Literal>): Evaluation {
  const result = results.get(id);
  if (writes.size === 0 || (result?.state !== "done" && result?.state !== "failed")) return results;
  const inputs = { ...result.inputs };
  for (const pin of pins) {
    const literal = writes.get(pin.name);
    if (literal !== undefined) inputs[pin.name] = literalAs(pin.type, literal);
  }
  if (result.state === "failed") return new Map(results).set(id, { ...result, inputs });
  const settled = Object.fromEntries(Object.entries(result.settled).map(([name, was]) => [name, writes.get(name) ?? was]));
  return new Map(results).set(id, { ...result, inputs, settled });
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
 * @param written whether what the next run will hand the step, where that
 * is known before it runs — what is written on it, where no wire feeds it,
 * or on the dial that does — is said as written, and each value as what is
 * written asks for it, a filter's as the test it is put to now: an edit said
 * as it is made, before the run it starts has read it, which may set the
 * dial too, as a filter given another column does
 */
export function holdsOf(node: PlacedNode, blueprint: Blueprint, kit: Kit, results: Evaluation, read: (path: string) => string, nameOf: (id: string) => string, written = false): Record<string, string> {
  const pins = kit.kinds.get(node.kind)?.inputs ?? [];
  const wireInto = (pin: Pin) => blueprint.wires.find((each) => each.to.node === node.id && each.to.pin === pin.name);
  /** What the next run will hand an input, as written, where it is known before it runs: what is written on it, or what it starts with; and what is written on a dial that feeds it, which a dial hands on as it is. Nothing, where a step works it out. */
  const writtenOn = (pin: Pin): Literal | undefined => {
    if (kit.types.get(pin.type)?.writable !== true) return undefined;
    const wire = wireInto(pin);
    if (!wire) return node.values[pin.name] ?? pin.initial;
    const from = blueprint.nodes.find((each) => each.id === wire.from.node);
    const dial = from && kit.kinds.get(from.kind);
    return dial?.role === "dial" ? (from?.values[wire.from.pin] ?? dial.inputs.find((input) => input.name === wire.from.pin)?.initial) : undefined;
  };
  const writes = new Map<string, Literal>();
  for (const pin of written ? pins : []) {
    const literal = writtenOn(pin);
    if (literal !== undefined) writes.set(pin.name, literal);
  }
  const ran = asWritten(results, node.id, pins, writes);
  const result = ran.get(node.id);
  /** What an input is handed: as the edit writes it, where asked; else as the last run handed it, or what the step settled on itself. */
  const valueOf = (pin: Pin): unknown => {
    const literal = writes.get(pin.name);
    if (literal !== undefined) return literalAs(pin.type, literal);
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
    return value === undefined || unread(pin) ? "" : said(value, node, pin, kit, ran, read);
  };
  return Object.fromEntries(pins.map((pin) => [pin.name, heldBy(pin)]));
}
