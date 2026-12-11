import { namesReadOf } from "./namesReadOf";
import { uniqueName } from "./uniqueName";

/** What could not be read, and on which line, counting from 1, comments and blank lines among them. */
export interface Problem {
  readonly line: number;
  readonly message: string;
}

/** A value written on an input: its words, and, where they are written as a name is, the node they would name, and the output of it after a dot. */
export interface Written {
  readonly text: string;
  readonly names?: { readonly node: string; readonly output?: string };
}

/** One line read as a node: its name, if it was given one, its kind, its title, what is written on it and where it stands. */
export interface Statement {
  readonly line: number;
  readonly id?: string;
  readonly kind: string;
  readonly title?: string;
  readonly args: readonly { readonly name: string; readonly value: Written }[];
  readonly at?: { readonly x: number; readonly y: number };
}

interface Token {
  readonly text: string;
  readonly quoted: boolean;
}

const NAME = /^[A-Za-z_][\w-]*$/;
const KIND = /^[a-z][a-z0-9-]*$/;
const ARGUMENT = /^([a-z][a-z0-9-]*):(.*)$/;
const REFERENCE = /^([A-Za-z_][\w-]*?)(?:\.([a-z][a-z0-9-]*))?$/;
const ESCAPES: Readonly<Record<string, string>> = { n: "\n", '"': '"', "\\": "\\" };
const EXAMPLE = "a line names a kind of node, as in: heat = weather-months station: D5";

/** A line's words, a quoted value as one word with its escapes undone, and nothing after a # that is not inside quotes. */
function tokensOf(line: string): Token[] | string {
  const tokens: Token[] = [];
  let at = 0;
  while (at < line.length) {
    const here = line[at] ?? "";
    if (/\s/.test(here)) at += 1;
    else if (here === "#") break;
    else if (here === '"') {
      let text = "";
      for (at += 1; line[at] !== '"'; at += 1) {
        if (at >= line.length) return "a quote is not closed";
        if (line[at] === "\\") {
          at += 1;
          text += ESCAPES[line[at] ?? ""] ?? line[at] ?? "";
        } else text += line[at];
      }
      at += 1;
      tokens.push({ text, quoted: true });
    } else {
      const start = at;
      // A word runs on to a space, or to a quote, which begins another.
      while (at < line.length && !/\s/.test(line[at] ?? "") && line[at] !== '"') at += 1;
      tokens.push({ text: line.slice(start, at), quoted: false });
    }
  }
  return tokens;
}

/** A value as it is written: quoted, it is words, whatever they are; bare, it may name a node, as a wire does. */
function writtenOf({ text, quoted }: Token): Written {
  const reference = quoted ? null : REFERENCE.exec(text);
  if (!reference?.[1]) return { text };
  return { text, names: { node: reference[1], ...(reference[2] !== undefined && { output: reference[2] }) } };
}

/** One line as a node: its name, its kind, its title, what is written on it, and where it stands; or what is wrong with it. */
function statementOf(tokens: readonly Token[], line: number): Statement | string {
  const named = tokens[1]?.text === "=" && !tokens[1].quoted;
  const id = named ? tokens[0] : undefined;
  if (id && (id.quoted || !NAME.test(id.text))) return `${id.text} cannot name a node: a name is letters, digits and dashes`;
  const kind = tokens[named ? 2 : 0];
  if (!kind || kind.quoted || !KIND.test(kind.text)) return EXAMPLE;
  let at = named ? 3 : 1;
  const title = tokens[at]?.quoted ? tokens[at]?.text : undefined;
  if (title !== undefined) at += 1;
  const args: { name: string; value: Written }[] = [];
  let where: Statement["at"];
  while (at < tokens.length) {
    const token = tokens[at] as Token;
    if (!token.quoted && token.text === "@") {
      const [x, y] = [Number(tokens[at + 1]?.text), Number(tokens[at + 2]?.text)];
      if (!Number.isFinite(x) || !Number.isFinite(y) || at + 3 !== tokens.length) return "@ ends a line with where the node stands: @ 40 120";
      where = { x, y };
      break;
    }
    const argument = token.quoted ? null : ARGUMENT.exec(token.text);
    if (!argument) return `${token.text} is not an input and its value, as in: station: D5`;
    const attached = argument[2] ?? "";
    const value = attached !== "" ? { text: attached, quoted: false } : tokens[at + 1];
    if (!value) return `${argument[1]}: has no value`;
    args.push({ name: argument[1] ?? "", value: writtenOf(value) });
    at += attached !== "" ? 1 : 2;
  }
  return { line, ...(id && { id: id.text }), kind: kind.text, ...(title !== undefined && { title }), args, ...(where && { at: where }) };
}

/**
 * The lines of a blueprint's text, each read as the node it writes, with its
 * line, and what is wrong with each line that cannot be: the first of the
 * two things reading the text is, and the one that needs to know no kind
 * there is. What each node takes, and so whether a name written on it is a
 * wire, is for whoever reads these with the kinds (`parseBlueprint`). A name
 * is given to one node only: a line that gives it again makes no node, and
 * is told which line gave it, and a name to give it instead, one no node of
 * the text is read under. A bench's text names every node, so a line copied
 * to write another, as a picture of something else, gives its name again.
 */
export function statementsOf(text: string): { readonly statements: readonly Statement[]; readonly problems: readonly Problem[] } {
  const statements: Statement[] = [];
  const problems: Problem[] = [];
  /** Each name given, and the line that gave it; and each line that gives one again. */
  const given = new Map<string, number>();
  const twice: { readonly line: number; readonly id: string; readonly kind: string }[] = [];
  text.split(/\r?\n/).forEach((source, index) => {
    const line = index + 1;
    const tokens = tokensOf(source);
    if (Array.isArray(tokens) && tokens.length === 0) return;
    const statement = typeof tokens === "string" ? tokens : statementOf(tokens, line);
    if (typeof statement === "string") problems.push({ line, message: statement });
    else if (statement.id !== undefined && given.has(statement.id)) twice.push({ line, id: statement.id, kind: statement.kind });
    else {
      if (statement.id !== undefined) given.set(statement.id, line);
      statements.push(statement);
    }
  });
  // A name offered in place of one given twice is none the text reads, which is known only once every line is read.
  const read = new Set(namesReadOf(statements));
  for (const { line, id, kind } of twice) problems.push({ line, message: `${id} is the name of line ${given.get(id)} already: give this one another name, as in: ${uniqueName(id, read)} = ${kind}` });
  return { statements, problems };
}
