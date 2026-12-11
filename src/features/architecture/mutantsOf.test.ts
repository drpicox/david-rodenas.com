import { describe, expect, it } from "vitest";
import { mutantsOf } from "./mutantsOf";

/** Each change found, as the line it is on and what it breaks. */
const found = (source: string) => mutantsOf(source).map(({ line, from }) => `${line} ${from}`);

describe("the mutants of a source: each one small change a test should catch", () => {
  it("turns a comparison, a condition and a truth into their opposites, one at a time", () => {
    const mutants = mutantsOf("const a = b === c && d;\nconst e = true;\n");
    expect(mutants.map(({ line, from, to }) => [line, from, to])).toEqual([
      [1, "===", "!=="],
      [1, "&&", "||"],
      [2, "true", "false"],
    ]);
    expect(mutants[1]?.text).toBe("const a = b === c || d;\nconst e = true;\n");
  });

  it("turns a bound over, and a step by one the other way", () => {
    expect(mutantsOf("if (i >= n) return i + 1;").map(({ from, to }) => `${from}→${to}`)).toEqual([">=→<", "+ 1→- 1"]);
  });

  it("turns a condition that sets a value into the other", () => {
    expect(mutantsOf("a ||= b;\nc &&= d;").map(({ from, to }) => `${from}→${to}`)).toEqual(["||=→&&=", "&&=→||="]);
  });

  /** A number that only begins with a one was taken for a step by one: `x + 12` became `x - 12`, and `+ 1e-9` became `- 1e-9`. */
  it("takes a step by one for one only where the number is one", () => {
    expect(found('const a = x + 12 + y + 1.5 + z - 1e-9 + (1n << 48n) + 2n;\nconst label = prefix + "1";')).toEqual([]);
    expect(mutantsOf("const last = items.length - 1;\nconst MASK = (1n << 48n) - 1n;").map(({ from, to }) => `${from}→${to}`)).toEqual(["- 1→+ 1", "- 1n→+ 1n"]);
  });

  it("leaves strings, the words of a template and comments alone, and what only looks like a comparison: generics, arrows and a property called true", () => {
    expect(mutantsOf('const s = "a === b"; // x && y\nconst t = `a || b ${c}`; /* true */\nconst m = new Map<string, number>(); const f = (x: number) => x;\nconst o = { true: 1 };')).toEqual([]);
  });

  /** Everything between a template's backticks was taken for its words: the code inside each `${…}`, where much of what a page says is decided, was never broken. */
  it("breaks the code inside a template's ${…}, and none of its words", () => {
    expect(found("const t = `${a || b} === c`;")).toEqual(["1 ||"]);
    expect(found("const said = `${count} ${count === 1 ? one : many}`;")).toEqual(["1 ==="]);
  });

  /** A template nested in another's `${…}` was read as code, its words broken and the code around it not. */
  it("reads a template nested in another's ${…}: the words of each left alone, the code in each ${…} broken", () => {
    const list = 'const li = `<ol>${items.map((item) => `<li class="${item === picked ? "on" : ""}">true && false</li>`).join("")}</ol>`;\nconst e = a === b;';
    expect(found(list)).toEqual(["1 ===", "2 ==="]);
    expect(found("const s = `a${`b${c && d}`}e` || f;")).toEqual(["1 &&", "1 ||"]);
  });

  it("reads on right after a truth, and past a quote escaped inside a string", () => {
    expect(mutantsOf("a = true && b").map(({ from }) => from)).toEqual(["true", "&&"]);
    expect(mutantsOf('s = "a \\" === b"; c === d;').map(({ text }) => text)).toEqual(['s = "a \\" === b"; c !== d;']);
  });

  /** The tests run with the types taken out, so no test can catch a type changed: the type check holds them, and every one was said to be a line no test checks. */
  it("leaves alone what only a type says", () => {
    expect(found("interface Dial { readonly dial?: false }\ntype Child = string | false;\nconst kinds = { a: 1 } satisfies Record<string, 1 | true>;\nconst x: boolean = true;")).toEqual(["4 true"]);
    expect(found('class Bench extends (kind === "dark" ? Dark : Light)<Kit> {}')).toEqual(["1 ==="]);
  });

  it("changes only the lines asked for", () => {
    expect(mutantsOf("const a = true;\nconst b = false;", new Set([2])).map(({ line }) => line)).toEqual([2]);
  });

  /** The lines asked for are git's, which ends a line only at a line feed, where the compiler ends one too at a carriage return alone and at the separators of lines and paragraphs: a change after one was put on a line git did not change. */
  it("counts lines as git does, by their line feeds alone", () => {
    expect(found('const s = "a\u2028b\u2029c";\nconst t = x === y;')).toEqual(["2 ==="]);
    expect(found("// a\rb\nconst t = x === y;")).toEqual(["2 ==="]);
    expect(mutantsOf('const s = "a\u2028b";\nconst t = x === y;', new Set([2])).map(({ from }) => from)).toEqual(["==="]);
  });

  it("leaves a shift alone, which only looks like a bound", () => {
    expect(mutantsOf("x >>= 1; y <<= 2;")).toEqual([]);
  });

  /** A quote inside a pattern was taken for the start of some words, which ran on to the next quote: no line after `/[\s"]/` was ever broken, in the text of a blueprint's reader or its printer, and nothing said so. */
  it("leaves a pattern alone, whatever it holds, and reads on past it", () => {
    expect(found('const A = /[\\s"]/;\nconst b = x === 1 && y;\n')).toEqual(["2 ===", "2 &&"]);
    expect(found("const C = /a\\/'|b===c/g.test(s) || t;")).toEqual(["1 ||"]);
    expect(found("if (/[/'`]/.test(s)) return true;")).toEqual(["1 true"]);
    expect(found("const url = /https?:\\/\\//;\nconst d = true;")).toEqual(["2 true"]);
    expect(found("const f = (s: string) => /\"/.test(s) && s;\nreturn /'/.test(s) || false;")).toEqual(["1 &&", "2 ||", "2 false"]);
    expect(found('const li = `<ol>${items.map((item) => `<li>${item}</li>`).join("")}</ol>`;\nconst e = a === b;'), "a closing tag in a template nested in another").toEqual(["2 ==="]);
  });

  /** What stands before a slash cannot say whether it begins a pattern or divides: a parenthesis closes the condition of an if, which a pattern may follow, as it closes a sum, which is divided. */
  it("tells a pattern from a division where only the sentence around them can", () => {
    expect(found('if (ok) /"/.test(s);\nconst b = x === 1;')).toEqual(["2 ==="]);
    expect(found("const half = (a + b) / 2 === c / 2;")).toEqual(["1 ==="]);
    expect(found("const share = range.of / 2 === b / 4;")).toEqual(["1 ==="]);
  });

  it("reads a division as a division, which only looks like a pattern", () => {
    expect(mutantsOf("const half = a / 2 === b / 2;").map(({ from }) => from)).toEqual(["==="]);
    expect(mutantsOf("f(a / b === c / d);").map(({ from }) => from)).toEqual(["==="]);
    expect(mutantsOf("const r = (x + 1) / y === z[0] / 2 && true;").map(({ from }) => from)).toEqual(["+ 1", "===", "&&", "true"]);
  });

  /** The tool breaks what is not committed yet, which may not read whole: a line that does not would otherwise hide the lines after it. */
  it("reads on past a line that is not code: a pattern ends on its line", () => {
    expect(found("const a = (/\nb === c;\nd = e / f;")).toEqual(["2 ==="]);
  });
});
