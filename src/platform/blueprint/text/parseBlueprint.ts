import type { Blueprint, PinRef, PlacedNode, Wire } from "../Blueprint";
import { fits } from "../fits";
import { flagOf } from "../flagOf";
import { holdsWords } from "./holdsWords";
import type { Kit } from "../kitOf";
import { namesReadOf } from "./namesReadOf";
import type { InputPin, Literal, NodeKind } from "../NodeKind";
import { type Problem, statementsOf, type Written } from "./statementsOf";
import type { Unread } from "./unreadSaid";

/** A blueprint read from its text, what could not be read and on which line, on which line each node is written, and where its line says it stands. */
export interface BlueprintRead {
  readonly blueprint: Blueprint;
  readonly problems: readonly Problem[];
  /** Whether every node's line said where it stands. */
  readonly placed: boolean;
  /** The nodes whose lines say where they stand. */
  readonly standing: ReadonlySet<string>;
  /** The line each node is written on, by its name, counted as a problem's is: where the text and what it draws point at each other. */
  readonly lines: ReadonlyMap<string, number>;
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
function literalFor(pin: InputPin, text: string, typeLabel: string): Literal | { readonly unread: Unread } {
  if (pin.type === "number") return Number.isFinite(Number(text)) && text.trim() !== "" ? Number(text) : { unread: { what: "number", input: pin.name, text } };
  if (pin.type === "flag") return flagOf(text) ?? { unread: { what: "flag", input: pin.name, text } };
  if (pin.type === "text") return text;
  return { unread: { what: "wire", input: pin.name, takes: typeLabel, text } };
}

/** A dial's value, as the input it is wired into takes it: a station's code stays words, a threshold is a number, and yes or no is no unless it says yes, as a run hands it. */
function valueAs(type: string | undefined, text: string): Literal {
  if (type === "text") return text;
  if (type === "flag") return flagOf(text) === true;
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
  const ids = namesReadOf(statements);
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
        problems.push({ line: statement.line, unread: { what: "notTaken", kind: statement.kind, input: name } });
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
        if (typeof literal === "object") problems.push({ line: statement.line, unread: literal.unread });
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
  const standing = new Set(statements.flatMap((statement, at) => (statement.at === undefined ? [] : [ids[at] as string])));
  const lines = new Map(statements.map((statement, at) => [ids[at] as string, statement.line]));
  return { blueprint: { nodes, wires }, problems, placed: standing.size === statements.length, standing, lines };
}
