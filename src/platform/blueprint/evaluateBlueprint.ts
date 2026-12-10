import type { Blueprint, PlacedNode, Wire } from "./Blueprint";
import type { Done, Evaluation, NodeResult } from "./Evaluation";
import type { Kit } from "./kitOf";
import type { Change, InputPin, Literal, NodeKind, Ran, RunContext } from "./NodeKind";
import { Pending } from "./Pending";

/** The nodes in an order where each comes after every node its wires come from, the document's order kept where nothing decides; and the ones caught in a circle, which no order can place. */
function ordered(blueprint: Blueprint): { order: PlacedNode[]; circled: PlacedNode[] } {
  const waitingOn = new Map(blueprint.nodes.map((node) => [node.id, 0]));
  const after = new Map<string, string[]>();
  for (const { from, to } of blueprint.wires) {
    if (!waitingOn.has(from.node) || !waitingOn.has(to.node)) continue;
    waitingOn.set(to.node, (waitingOn.get(to.node) ?? 0) + 1);
    after.set(from.node, [...(after.get(from.node) ?? []), to.node]);
  }
  const byId = new Map(blueprint.nodes.map((node) => [node.id, node]));
  const ready = blueprint.nodes.filter((node) => waitingOn.get(node.id) === 0).map((node) => node.id);
  const order: PlacedNode[] = [];
  for (let id = ready.shift(); id !== undefined; id = ready.shift()) {
    const node = byId.get(id);
    if (node) order.push(node);
    for (const next of after.get(id) ?? []) {
      const left = (waitingOn.get(next) ?? 0) - 1;
      waitingOn.set(next, left);
      if (left === 0) ready.push(next);
    }
  }
  const placed = new Set(order);
  return { order, circled: blueprint.nodes.filter((node) => !placed.has(node)) };
}

const flagOf = (value: unknown) => value === true || value === "yes" || value === "true" || value === "on" || value === 1;

/** A value written by hand, as the input takes it: a typed "12" is twelve, a "yes" is true. */
function literalAs(type: string, literal: Literal): unknown {
  if (type === "number") return Number(literal);
  if (type === "flag") return flagOf(literal);
  if (type === "text") return String(literal);
  return literal;
}

type Resolved = { readonly inputs: Record<string, unknown>; readonly changes: Record<string, Change> } | { readonly result: NodeResult };

/** What a run needs to know of the blueprint at every node: the wire into each input, and the kind of each node. */
interface Surveyed {
  readonly into: ReadonlyMap<string, Wire>;
  readonly kindOf: ReadonlyMap<string, NodeKind | undefined>;
}

const pinKey = (node: string, pin: string) => `${node}\u0000${pin}`;

/**
 * Everything a node is handed — along its wires, written on it, or what its
 * inputs start with — or why it cannot be handed it. Only what a hand writes
 * is handed as written: words where only a wire brings what is wanted, a
 * table, are no table, and a run handed them as one threw at them, so the
 * node lacks it as though nothing were written there. With a figure a wire
 * brings as it was given comes how it is read, where the node it comes from
 * says it is a change; made into another type on its way, it is no longer
 * that figure.
 */
function resolve(node: PlacedNode, kind: NodeKind, { into, kindOf }: Surveyed, kit: Kit, results: ReadonlyMap<string, NodeResult>): Resolved {
  const inputs: Record<string, unknown> = {};
  const changes: Record<string, Change> = {};
  const missing: string[] = [];
  for (const pin of kind.inputs) {
    const wire = into.get(pinKey(node.id, pin.name));
    if (wire) {
      const upstream = results.get(wire.from.node);
      if (upstream?.state !== "done") return { result: heldBack(wire.from.node, upstream) };
      const given = kindOf.get(wire.from.node)?.outputs.find((output) => output.name === wire.from.pin);
      if (!given) return { result: { state: "failed", inputs, message: `${wire.from.node} gives no ${wire.from.pin}`, key: [] } };
      const made = handed(upstream.outputs[wire.from.pin], given.type, pin, kit);
      if ("refused" in made) return { result: { state: "failed", inputs, message: made.refused, key: [] } };
      inputs[pin.name] = made.value;
      const change = upstream.changes?.[wire.from.pin];
      if (change && given.type === pin.type) changes[pin.name] = change;
    } else if (node.values[pin.name] !== undefined && kit.types.get(pin.type)?.writable === true) inputs[pin.name] = literalAs(pin.type, node.values[pin.name] as Literal);
    else if (pin.initial !== undefined) inputs[pin.name] = literalAs(pin.type, pin.initial);
    // Said by the label a reader sees on the node, not the name the text gives it: a stack lacks its first, not its a.
    else if (!pin.optional) missing.push(pin.label);
  }
  return missing.length > 0 ? { result: { state: "missing", pins: missing } } : { inputs, changes };
}

/**
 * A node held back by one before it that did not answer: by what holds that
 * one back, where it is held back too, so that every node after one that
 * failed names the one that failed, and every node after a file on its way,
 * the file.
 */
function heldBack(from: string, upstream: NodeResult | undefined): NodeResult {
  if (upstream?.state === "blocked") return { state: "blocked", by: upstream.by, ...(upstream.fetching !== undefined && { fetching: upstream.fetching }) };
  return { state: "blocked", by: from, ...(upstream?.state === "waiting" && { fetching: upstream.path }) };
}

/**
 * What a node gave the last time it answered, as the kind it is: in the run
 * before, or, where that one could not answer it either, what it kept then.
 * A node written again as another kind under the same name gave nothing as
 * this one: the bars it drew are no last picture of the lines it draws now.
 */
function lastAnswer(result: NodeResult | undefined, kind: NodeKind | undefined): Done | undefined {
  if (result === undefined || result.state === "unknown") return undefined;
  const last = result.state === "done" ? result : result.was;
  return last?.key[0] === kind ? last : undefined;
}

/** A node a run cannot answer anew, keeping the last answer there was, where there was one. */
function keeping(result: NodeResult, was: Done | undefined): NodeResult {
  return was === undefined || result.state === "done" || result.state === "unknown" ? result : { ...result, was };
}

/** What flows out of one pin, made into what the input it is wired to takes. */
function handed(value: unknown, from: string, pin: InputPin, kit: Kit): { value: unknown } | { refused: string } {
  if (from === pin.type) return { value };
  const becomes = kit.types.get(from)?.becomes?.[pin.type];
  if (becomes) return { value: becomes(value) };
  const label = (type: string) => kit.types.get(type)?.label ?? type;
  return { refused: `${label(from)} cannot go into ${pin.label}, which takes ${label(pin.type)}` };
}

const same = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((value, at) => Object.is(value, b[at]));

/** One line on what a node gave: its own words, or else its first output said as its type says things, or else what it painted. */
function saidOf(kind: NodeKind, ran: Ran, kit: Kit): string {
  if (ran.said !== undefined) return ran.said;
  const first = kind.outputs[0];
  if (first && ran.outputs && first.name in ran.outputs) return kit.types.get(first.type)?.describe(ran.outputs[first.name]) ?? "";
  return ran.painting?.caption ?? "";
}

/**
 * A blueprint run: every node, in an order where it comes after the nodes it
 * needs, handed what they gave. A node whose kind and inputs are the very
 * ones of the run before is not run again — what it gave is kept — so moving
 * a dial runs only what follows the dial. A node that throws says why; one
 * waiting for a file says which; and the nodes after either are held back.
 * One that cannot answer keeps what it gave the last time it did.
 */
export function evaluateBlueprint(blueprint: Blueprint, kit: Kit, context: RunContext, before?: Evaluation): Evaluation {
  const results = new Map<string, NodeResult>();
  const surveyed: Surveyed = {
    into: new Map(blueprint.wires.map((wire) => [pinKey(wire.to.node, wire.to.pin), wire])),
    kindOf: new Map(blueprint.nodes.map((node) => [node.id, kit.kinds.get(node.kind)])),
  };
  const { order, circled } = ordered(blueprint);
  const was = (id: string) => lastAnswer(before?.get(id), surveyed.kindOf.get(id));
  for (const node of circled) results.set(node.id, keeping({ state: "failed", inputs: {}, message: "it waits on itself, round a circle of wires", key: [] }, was(node.id)));
  for (const node of order) {
    const kind = kit.kinds.get(node.kind);
    if (!kind) {
      results.set(node.id, { state: "unknown" });
      continue;
    }
    const resolved = resolve(node, kind, surveyed, kit, results);
    if ("result" in resolved) {
      results.set(node.id, keeping(resolved.result, was(node.id)));
      continue;
    }
    const { inputs, changes } = resolved;
    // How a figure is read is part of what a node runs on: the same 5 is another answer read a year than a decade.
    const key = [kind, ...kind.inputs.map((pin) => inputs[pin.name]), ...kind.inputs.map((pin) => changes[pin.name])];
    const kept = before?.get(node.id);
    if ((kept?.state === "done" || kept?.state === "failed") && same(kept.key, key)) {
      results.set(node.id, kept);
      continue;
    }
    try {
      // Its own, since what each node is told of its figures is its own; the files are everyone's.
      const ran = kind.run(inputs, { read: (path) => context.read(path), changeOf: (input) => changes[input] });
      results.set(node.id, { state: "done", inputs, outputs: ran.outputs ?? {}, painting: ran.painting, settled: ran.settled ?? {}, said: saidOf(kind, ran, kit), ...(ran.changes && { changes: ran.changes }), ...(ran.means && { means: ran.means }), key });
    } catch (error) {
      const unanswered: NodeResult = error instanceof Pending ? { state: "waiting", path: error.path } : { state: "failed", inputs, message: error instanceof Error ? error.message : String(error), key };
      results.set(node.id, keeping(unanswered, was(node.id)));
    }
  }
  return results;
}
