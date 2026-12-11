import type { Blueprint, PlacedNode } from "../../platform/blueprint/Blueprint";
import type { Evaluation } from "../../platform/blueprint/Evaluation";
import type { Kit } from "../../platform/blueprint/kitOf";
import { numberSaid } from "../../platform/blueprint/numberSaid";
import { resolvedEditor } from "../../platform/blueprint/resolvedEditor";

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
 * What an input of a step holds once the blueprint has run, said: what it
 * was handed, written or brought, or what it settled on itself; and, where
 * a wire brings what no hand writes — a table, a line — the step it comes
 * from, by the name it is called by.
 */
function heldBy(node: PlacedNode, pin: Pin, blueprint: Blueprint, kit: Kit, results: Evaluation, read: (path: string) => string, nameOf: (id: string) => string): string {
  const wire = blueprint.wires.find((each) => each.to.node === node.id && each.to.pin === pin.name);
  if (wire && kit.types.get(pin.type)?.writable !== true) return nameOf(wire.from.node);
  const result = results.get(node.id);
  const value = result?.state === "done" ? (result.inputs[pin.name] ?? result.settled[pin.name]) : undefined;
  return value === undefined ? "" : said(value, node, pin, kit, results, read);
}

/**
 * What each input of a step holds, by its name, said as a reader reads it,
 * for the blanks of its kind's sentence (`sentenceOf`): Count the torrid
 * nights each year at Badalona - Museu, not at WU; Keep the rows where year
 * is between 2017 and 2021; with the fitted line from Each decade. Said once
 * the blueprint has run, since what a step was handed is what it holds, and
 * what it settled on itself, the column a trend runs along, is known only
 * then: before, and of a kind there is none of, nothing.
 *
 * @param nameOf a step by the name the rest of the list calls it by, for the step a table or a line comes from: the trend, which works out Each decade, as Each decade
 */
export function holdsOf(node: PlacedNode, blueprint: Blueprint, kit: Kit, results: Evaluation, read: (path: string) => string, nameOf: (id: string) => string): Record<string, string> {
  const kind = kit.kinds.get(node.kind);
  return Object.fromEntries((kind?.inputs ?? []).map((pin) => [pin.name, heldBy(node, pin, blueprint, kit, results, read, nameOf)]));
}
