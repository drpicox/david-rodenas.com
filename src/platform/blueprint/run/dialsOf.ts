import type { Blueprint, PinRef } from "../Blueprint";
import type { Evaluation } from "../Evaluation";
import type { Kit } from "../kitOf";
import type { Literal } from "../NodeKind";
import { reachesOneSeries } from "../answers/reachesOneSeries";
import { type Resolved, resolvedEditor } from "./resolvedEditor";
import { saidBy } from "./saidBy";

/** A dial on the board: what it is called, what it holds, how it is turned, and what it holds said as a reader would say it. */
export interface Dial {
  readonly node: string;
  readonly label: string;
  readonly value: Literal;
  readonly editor: Resolved;
  readonly said: string;
  /** What the value chosen is, where the list it is chosen from says: the daily minimum at least 25 °C, under torrid nights. */
  readonly about?: string;
  /** The inputs it is wired into. */
  readonly targets: readonly PinRef[];
}

/**
 * What the node a dial turns took the value it was handed to mean, the last
 * time it ran with that very value — torrid nights, with its threshold
 * moved to 22, the daily minimum at least 22 °C — kept while it waits for a
 * file; nothing where it has not run with it, or said nothing of it.
 */
function meantBy(evaluation: Evaluation | undefined, target: PinRef | undefined, value: Literal): string | undefined {
  const result = target && evaluation?.get(target.node);
  const last = result === undefined || result.state === "unknown" ? undefined : result.state === "done" ? result : result.was;
  return target && last && String(last.inputs[target.pin]) === String(value) ? last.means?.[target.pin] : undefined;
}

/**
 * The dials of a blueprint, as the board shows them, in the order the
 * blueprint's text has them. A dial is turned the way the first input it is
 * wired into is written on the board: a slider for a range, a list for a
 * choice; it is called what it is titled, or else what that input is called,
 * or else what the kit calls a dial; and says what the value chosen is, as
 * the node it turns took it, where the node says, or else where the list
 * says, so that a reader is not left to guess what torrid nights are from
 * their name, nor told a torrid night's own threshold where the node counts
 * by another. A list offers nothing that pools many series — every station
 * — where what the dial turns is drawn as one series.
 */
export function dialsOf(blueprint: Blueprint, kit: Kit, read: (path: string) => string, evaluation?: Evaluation): Dial[] {
  const byId = new Map(blueprint.nodes.map((node) => [node.id, node]));
  return blueprint.nodes
    .filter((node) => kit.kinds.get(node.kind)?.role === "dial")
    .map((node) => {
      const targets = blueprint.wires.filter((wire) => wire.from.node === node.id).map((wire) => wire.to);
      const first = targets[0];
      const target = first && byId.get(first.node);
      const pin = target && kit.kinds.get(target.kind)?.inputs.find((input) => input.name === first.pin);
      const resolved: Resolved = target && pin ? resolvedEditor(target, pin, kit, read, evaluation, "board") : { kind: "text" };
      const value = node.values["value"] ?? 0;
      // Every station, pooled into a picture of one series, stands their years on one another: not offered there, unless it is what the dial is set to.
      const pooled = resolved.kind === "choice" && resolved.choices.some((choice) => choice.pools) && reachesOneSeries(blueprint, kit, targets.map((each) => each.node));
      const editor: Resolved = pooled && resolved.kind === "choice" ? { ...resolved, choices: resolved.choices.filter((choice) => !choice.pools || choice.value === String(value)) } : resolved;
      const about = meantBy(evaluation, first, value) ?? (editor.kind === "choice" ? editor.choices.find((choice) => choice.value === String(value))?.about : undefined);
      return { node: node.id, label: node.title ?? pin?.label ?? kit.kinds.get(node.kind)?.title.toLowerCase() ?? "dial", value, editor, said: saidBy(editor, value), ...(about && { about }), targets };
    });
}
