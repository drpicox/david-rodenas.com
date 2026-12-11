import ts from "typescript";
import { sourceFileOf } from "./sourceFileOf";

/** One small change to a source: where, what it was, what it became, and the whole source with it. */
export interface Mutant {
  readonly line: number;
  readonly from: string;
  readonly to: string;
  readonly text: string;
}

/** Each operator and what it is turned into: a comparison into its opposite, a condition into the other, a bound over. */
const OPPOSITES: ReadonlyMap<ts.SyntaxKind, string> = new Map([
  [ts.SyntaxKind.EqualsEqualsEqualsToken, "!=="],
  [ts.SyntaxKind.ExclamationEqualsEqualsToken, "==="],
  [ts.SyntaxKind.AmpersandAmpersandToken, "||"],
  [ts.SyntaxKind.BarBarToken, "&&"],
  [ts.SyntaxKind.AmpersandAmpersandEqualsToken, "||="],
  [ts.SyntaxKind.BarBarEqualsToken, "&&="],
  [ts.SyntaxKind.GreaterThanEqualsToken, "<"],
  [ts.SyntaxKind.LessThanEqualsToken, ">"],
]);
/** A step by one, and the sign that takes it the other way. */
const STEPS: ReadonlyMap<ts.SyntaxKind, string> = new Map([
  [ts.SyntaxKind.PlusToken, "-"],
  [ts.SyntaxKind.MinusToken, "+"],
]);
const TRUTHS: ReadonlyMap<ts.SyntaxKind, string> = new Map([
  [ts.SyntaxKind.TrueKeyword, "false"],
  [ts.SyntaxKind.FalseKeyword, "true"],
]);

/** Whether a number written is one, as a number or as a big one. */
const isOne = (node: ts.Expression) => (ts.isNumericLiteral(node) && node.text === "1") || (ts.isBigIntLiteral(node) && node.text === "1n");

/**
 * The mutants of a source: each one small change that a test worth having
 * would catch — `===` into `!==`, `&&` into `||`, `>=` into `<`, `true` into
 * `false`, a step by one the other way — made one at a time, in code only:
 * strings, the words of a template, patterns, comments and types are left
 * alone, and so is what only looks like a comparison, a generic or a shift,
 * while the code inside a template's `${…}` is broken as any other. The code
 * is found by the compiler, as the graph is, since the characters alone
 * cannot say where it is: a slash after a parenthesis may begin a pattern or
 * divide, and a backtick may end a template or begin one nested in it; a
 * reader of them that guessed wrong broke words, and left lines of code
 * unbroken without a word. Only on the `lines` asked for, if any.
 */
export function mutantsOf(source: string, lines: ReadonlySet<number> | null = null): Mutant[] {
  const file = sourceFileOf(source);
  const found: { at: number; from: string; to: string }[] = [];
  const visit = (node: ts.Node): void => {
    // The tests run with the types taken out, so none could catch a type changed; the type check holds those. What a class extends is code, though it stands among them.
    if (ts.isTypeNode(node) && !ts.isExpressionWithTypeArguments(node)) return;
    if (ts.isBinaryExpression(node)) {
      const operator = node.operatorToken;
      const at = operator.getStart(file);
      const opposite = OPPOSITES.get(operator.kind);
      const step = STEPS.get(operator.kind);
      if (opposite) found.push({ at, from: operator.getText(file), to: opposite });
      else if (step && isOne(node.right)) {
        const from = source.slice(at, node.right.end);
        found.push({ at, from, to: `${step}${from.slice(1)}` });
      }
    }
    const truth = TRUTHS.get(node.kind);
    if (truth) found.push({ at: node.getStart(file), from: node.getText(file), to: truth });
    ts.forEachChild(node, visit);
  };
  visit(file);
  // An operator is met before what it joins is read, so the order they stand in is found again.
  found.sort((one, other) => one.at - other.at);
  // The lines asked for are git's, which ends a line only at a line feed, where the compiler ends one too at a carriage return alone and at the separators of lines and paragraphs.
  const lineOf = (at: number) => source.slice(0, at).split("\n").length;
  return found.filter(({ at }) => !lines || lines.has(lineOf(at))).map(({ at, from, to }) => ({ line: lineOf(at), from, to, text: source.slice(0, at) + to + source.slice(at + from.length) }));
}
