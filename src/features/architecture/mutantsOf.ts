/** One small change to a source: where, what it was, what it became, and the whole source with it. */
export interface Mutant {
  readonly line: number;
  readonly from: string;
  readonly to: string;
  readonly text: string;
}

/** Each operator and what it is turned into: a comparison into its opposite, a condition into the other, a bound over, a step by one the other way. */
const OPPOSITES: readonly (readonly [string, string])[] = [
  ["===", "!=="],
  ["!==", "==="],
  ["&&", "||"],
  ["||", "&&"],
  [">=", "<"],
  ["<=", ">"],
  ["+ 1", "- 1"],
  ["- 1", "+ 1"],
];
const WORDS: readonly (readonly [string, string])[] = [
  ["true", "false"],
  ["false", "true"],
];
const PART_OF_A_NAME = /[\w$]/;
/**
 * What may stand right before a pattern, as in `x = /a/`, `f(/a/)` or
 * `(s) => /a/`; before a division stands what is divided, as in `a / b` or
 * `(a + b) / 2`. Not a `<` or a `>` of their own: a template nested in
 * another is read as code, and the `</li>` of its markup would begin a
 * pattern that ran on past the template's end.
 */
const BEFORE_A_PATTERN = /(?:[(,=:[!&|?{;~^]|=>)$/;
const WORDS_BEFORE_A_PATTERN = new Set(["return", "typeof", "instanceof", "case", "do", "else", "in", "of", "new", "delete", "void", "throw", "yield", "await"]);

/** Whether a slash may begin a pattern, by what stands before it, past any spaces: nothing, an operator, or a word such as return. */
function beginsAPattern(source: string, at: number): boolean {
  let before = at - 1;
  while (before >= 0 && /\s/.test(source[before] ?? "")) before -= 1;
  // Long enough for the longest word a pattern may follow, and a letter more: a word that runs on past that is some other name.
  const last = source.slice(Math.max(0, before - 11), before + 1);
  return last === "" || BEFORE_A_PATTERN.test(last) || WORDS_BEFORE_A_PATTERN.has(/[\w$]+$/.exec(last)?.[0] ?? "");
}

/** Where the pattern a slash begins ends: at the slash that closes it, not escaped nor inside a class of characters, on the same line; nothing, where no slash there closes it. */
function patternEnd(source: string, at: number): number | null {
  let inClass = false;
  for (let end = at + 1; end < source.length; end += 1) {
    const char = source[end];
    if (char === "\\") end += 1;
    else if (char === "\n") return null;
    else if (char === "[") inClass = true;
    else if (char === "]") inClass = false;
    else if (char === "/" && !inClass) return end;
  }
  return null;
}

/**
 * The mutants of a source: each one small change that a test worth having
 * would catch — `===` into `!==`, `&&` into `||`, `>=` into `<`, `true` into
 * `false`, a step by one the other way — made one at a time, in code only:
 * strings, templates, patterns and comments are left alone, and so is what
 * only looks like a comparison, a generic or a shift. Only on the `lines`
 * asked for, if any; and at most `most` of them, the first, the last, and
 * evenly between.
 */
export function mutantsOf(source: string, lines: ReadonlySet<number> | null = null, most = Number.POSITIVE_INFINITY): Mutant[] {
  const found: { at: number; from: string; to: string }[] = [];
  let closing = "";
  for (let at = 0; at < source.length; at += 1) {
    const char = source[at] ?? "";
    if (closing) {
      if (closing !== "\n" && closing !== "*/" && char === "\\") at += 1;
      else if (source.startsWith(closing, at)) {
        at += closing.length - 1;
        closing = "";
      }
      continue;
    }
    if (source.startsWith("//", at)) closing = "\n";
    else if (source.startsWith("/*", at)) closing = "*/";
    else if (char === '"' || char === "'" || char === "`") closing = char;
    if (closing) continue;
    // A pattern is read whole: a quote inside it begins no words, which would run on to the next quote, past every line between.
    const pattern = char === "/" && beginsAPattern(source, at) ? patternEnd(source, at) : null;
    if (pattern !== null) {
      at = pattern;
      continue;
    }
    const operator = OPPOSITES.find(([from]) => source.startsWith(from, at));
    // A bound after `<`, `>` or `=` is part of a shift or of something else.
    if (operator && !(operator[0].length === 2 && /[<>=!]/.test(source[at - 1] ?? "") && /[<>]=/.test(operator[0]))) {
      found.push({ at, from: operator[0], to: operator[1] });
      at += operator[0].length - 1;
      continue;
    }
    const word = WORDS.find(([from]) => source.startsWith(from, at) && !PART_OF_A_NAME.test(source[at - 1] ?? "") && !PART_OF_A_NAME.test(source[at + from.length] ?? ""));
    if (word) {
      found.push({ at, from: word[0], to: word[1] });
      at += word[0].length - 1;
    }
  }
  const lineOf = (at: number) => source.slice(0, at).split("\n").length;
  const asked = found.filter(({ at }) => !lines || lines.has(lineOf(at)));
  const kept = asked.length <= most ? asked : Array.from({ length: most }, (_, index) => asked[most === 1 ? 0 : Math.round((index * (asked.length - 1)) / (most - 1))]).filter((one) => one !== undefined);
  return kept.map(({ at, from, to }) => ({ line: lineOf(at), from, to, text: source.slice(0, at) + to + source.slice(at + from.length) }));
}
