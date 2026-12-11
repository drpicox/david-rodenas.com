import type { Blueprint, PinRef, PlacedNode, Wire } from "./Blueprint";
import { fits } from "./fits";
import { holdsWords } from "./holdsWords";
import type { Kit } from "./kitOf";
import type { InputPin, Literal, NodeKind } from "./NodeKind";
import { type Problem, type Statement, statementsOf, type Written } from "./statementsOf";
import { uniqueName } from "./uniqueName";

/** A blueprint read from its text, what could not be read and on which line, and whether every node said where it stands. */
export interface BlueprintRead {
  readonly blueprint: Blueprint;
  readonly problems: readonly Problem[];
  readonly placed: boolean;
}

/** The name of each statement's node: the one its line gives it, or its kind's, numbered apart from every other, since every name a line gives is kept for that line's node. */
function namesOf(statements: readonly Statement[]): string[] {
  const taken = new Set(statements.flatMap((statement) => (statement.id === undefined ? [] : [statement.id])));
  return statements.map((statement) => {
    if (statement.id !== undefined) return statement.id;
    const id = uniqueName(statement.kind, taken);
    taken.add(id);
    return id;
  });
}

/**
 * The wire a value written on an input stands for, where it names another
 * node, out of its first output or the one named after a dot, and what that
 * gives could go into the input — or into an input of a kind there is none
 * of, which is kept for whoever has that kind.
 */
function wireOf({ names }: Written, into: PinRef, pin: InputPin | undefined, kinds: ReadonlyMap<string, NodeKind | undefined>, kit: Kit): Wire | undefined {
  if (names === undefined || names.node === into.node || !kinds.has(names.node)) return undefined;
  // Where an input names a column, or holds words of its own, a name is those words — a dial is often called what it sets — and a wire there names the output, after a dot.
  if (pin !== undefined && holdsWords(pin) && names.output === undefined) return undefined;
  const from = kinds.get(names.node);
  const out = names.output ?? from?.outputs[0]?.name ?? "value";
  // A column called as a node is called is a column: a name is a wire only where what the node gives could go.
  const given = from?.outputs.find((output) => output.name === out)?.type;
  return pin === undefined || given === undefined || fits(kit, given, pin.type) ? { from: { node: names.node, pin: out }, to: into } : undefined;
}

/** A value written by hand, as its input takes it; or why it cannot be. */
function literalFor(pin: InputPin, text: string, typeLabel: string): Literal | { problem: string } {
  if (pin.type === "number") return Number.isFinite(Number(text)) && text.trim() !== "" ? Number(text) : { problem: `${pin.name} takes a number, not ${text}` };
  if (pin.type === "flag") {
    if (/^(yes|true|on)$/.test(text)) return true;
    if (/^(no|false|off)$/.test(text)) return false;
    return { problem: `${pin.name} takes yes or no, not ${text}` };
  }
  if (pin.type === "text") return text;
  return { problem: `${pin.name} takes ${typeLabel}, wired from a node: ${text} names none` };
}

/** A dial's value, as the input it is wired into takes it: a station's code stays words, a threshold is a number. */
function valueAs(type: string | undefined, text: string): Literal {
  if (type === "text") return text;
  if (type === "flag") return /^(yes|true|on)$/.test(text);
  const number = Number(text);
  return type === "number" || (Number.isFinite(number) && text.trim() !== "") ? number : text;
}

/**
 * A blueprint from its text: one node a line, `name = kind "Title" input:
 * value … @ x y`, where a value that names another node — or one of its
 * outputs, after a dot — is a wire from it, wherever what it gives could go
 * into that input; but where an input names a column, or holds words of its
 * own, a bare name is those words, and a wire names the output after a dot.
 * The text is what a page writes a blueprint in, what a link
 * carries and what an agent can read, so a line that cannot be read is said,
 * by its number, and the rest is read anyway. Its lines are read first,
 * as nodes, knowing no kind (`statementsOf`); then, knowing the kinds, each
 * value written on a node as a wire or as what its input takes.
 */
export function parseBlueprint(text: string, kit: Kit): BlueprintRead {
  const read = statementsOf(text);
  const { statements } = read;
  const problems = [...read.problems];
  const ids = namesOf(statements);
  const kinds = new Map(statements.map((statement, at) => [ids[at] as string, kit.kinds.get(statement.kind)]));
  const wires: Wire[] = [];
  const later: { node: string; values: Record<string, Literal>; pin: string; text: string }[] = [];
  const nodes = statements.map((statement, at): PlacedNode => {
    const id = ids[at] as string;
    const kind = kinds.get(id);
    const values: Record<string, Literal> = {};
    for (const { name, value } of statement.args) {
      const pin = kind?.inputs.find((input) => input.name === name);
      if (kind && !pin) {
        problems.push({ line: statement.line, message: `${statement.kind} takes no ${name}` });
        continue;
      }
      const wire = wireOf(value, { node: id, pin: name }, pin, kinds, kit);
      if (wire) wires.push(wire);
      // A kind there is none of keeps what is written on it as it was written, for whoever has that kind.
      else if (!pin) values[name] = value.text;
      // A dial's value waits until it is known what it is wired into. Its input's type says so, never its word: a word can be any word, even later.
      else if (pin.type === "value") later.push({ node: id, values, pin: name, text: value.text });
      else {
        const literal = literalFor(pin, value.text, kit.types.get(pin.type)?.label ?? pin.type);
        if (typeof literal === "object") problems.push({ line: statement.line, message: literal.problem });
        else values[name] = literal;
      }
    }
    return { id, kind: statement.kind, x: statement.at?.x ?? 0, y: statement.at?.y ?? 0, ...(statement.title !== undefined && { title: statement.title }), values };
  });

  // A dial's value is read once its wires are known: it is whatever the first input it is wired into takes.
  for (const { node, values, pin, text: written } of later) {
    const into = wires.find((wire) => wire.from.node === node);
    const type = into && kinds.get(into.to.node)?.inputs.find((input) => input.name === into.to.pin)?.type;
    values[pin] = valueAs(type, written);
  }
  problems.sort((a, b) => a.line - b.line);
  return { blueprint: { nodes, wires }, problems, placed: statements.every((statement) => statement.at !== undefined) };
}
