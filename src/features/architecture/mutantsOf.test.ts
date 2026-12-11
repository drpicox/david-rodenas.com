import { describe, expect, it } from "vitest";
import { mutantsOf } from "./mutantsOf";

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

  it("leaves strings, templates and comments alone, and what only looks like a comparison: generics and arrows", () => {
    expect(mutantsOf('const s = "a === b"; // x && y\nconst t = `${a || b}`; /* true */\nconst m = new Map<string, number>(); const f = (x: number) => x;')).toEqual([]);
  });

  it("reads on right after a truth, and past a quote escaped inside a string", () => {
    expect(mutantsOf("a = true && b").map(({ from }) => from)).toEqual(["true", "&&"]);
    expect(mutantsOf('s = "a \\" === b"; c === d;').map(({ text }) => text)).toEqual(['s = "a \\" === b"; c !== d;']);
  });

  it("changes only the lines asked for", () => {
    expect(mutantsOf("const a = true;\nconst b = false;", new Set([2])).map(({ line }) => line)).toEqual([2]);
  });

  it("makes at most as many as asked, spread over what there is: the first, the last, and evenly between", () => {
    const many = Array.from({ length: 10 }, (_, index) => `const v${index} = true;`).join("\n");
    expect(mutantsOf(many, null, 3).map(({ line }) => line)).toEqual([1, 6, 10]);
  });

  it("leaves a shift alone, which only looks like a bound", () => {
    expect(mutantsOf("x >>= 1; y <<= 2;")).toEqual([]);
  });

  /** A quote inside a pattern was taken for the start of some words, which ran on to the next quote: no line after `/[\s"]/` was ever broken, in the text of a blueprint's reader or its printer, and nothing said so. */
  it("leaves a pattern alone, whatever it holds, and reads on past it", () => {
    const found = (source: string) => mutantsOf(source).map(({ line, from }) => `${line} ${from}`);
    expect(found('const A = /[\\s"]/;\nconst b = x === 1 && y;\n')).toEqual(["2 ===", "2 &&"]);
    expect(found("const C = /a\\/'|b===c/g.test(s) || t;")).toEqual(["1 ||"]);
    expect(found("if (/[/'`]/.test(s)) return true;")).toEqual(["1 true"]);
    expect(found("const url = /https?:\\/\\//;\nconst d = true;")).toEqual(["2 true"]);
    expect(found("const f = (s: string) => /\"/.test(s) && s;\nreturn /'/.test(s) || false;")).toEqual(["1 &&", "2 ||", "2 false"]);
    expect(found("const li = `<ol>${items.map((item) => `<li>${item}</li>`).join(\"\")}</ol>`;\nconst e = a === b;"), "a closing tag in a template nested in another, which the scanner reads as code").toEqual(["2 ==="]);
  });

  it("reads a division as a division, which only looks like a pattern", () => {
    expect(mutantsOf("const half = a / 2 === b / 2;").map(({ from }) => from)).toEqual(["==="]);
    expect(mutantsOf("f(a / b === c / d);").map(({ from }) => from)).toEqual(["==="]);
    expect(mutantsOf("const r = (x + 1) / y === z[0] / 2 && true;").map(({ from }) => from)).toEqual(["+ 1", "===", "&&", "true"]);
  });

  /** A slash read as code where it is not, in markup a template nested in another holds, would otherwise run on to a slash lines away, and every line between would go unbroken. */
  it("ends a pattern on its line: a slash no other closes there begins none", () => {
    expect(mutantsOf("const a = (/\nb === c;\nd = e / f;").map(({ line, from }) => `${line} ${from}`)).toEqual(["2 ==="]);
  });
});
