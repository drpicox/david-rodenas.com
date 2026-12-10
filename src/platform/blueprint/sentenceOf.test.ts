import { describe, expect, it } from "vitest";
import { type SentencePart, sentenceOf } from "./sentenceOf";

/** A sentence as it reads: its words, what each blank holds, and the parts in brackets that are said. */
const read = (parts: readonly SentencePart[]): string =>
  parts.map((part) => ("words" in part ? part.words : "blank" in part ? part.holds : part.said ? read(part.run) : "")).join("");

const FILTER = "Keep the rows where {column} {is}[ {value}]";

describe("a kind of step said as a sentence", () => {
  it("says its words as they are written, and in each blank what the input it names holds: Keep the rows where whole equals yes", () => {
    const parts = sentenceOf(FILTER, { column: "whole", is: "equals", value: "yes" });
    expect(read(parts)).toBe("Keep the rows where whole equals yes");
    expect(parts.slice(0, 4)).toEqual([{ words: "Keep the rows where " }, { blank: "column", holds: "whole" }, { words: " " }, { blank: "is", holds: "equals" }]);
  });

  it("says a part in brackets only where the input it names holds something: a filter asking for nothing more ends at its test", () => {
    expect(read(sentenceOf(FILTER, { column: "whole", is: "has a value", value: "" }))).toBe("Keep the rows where whole has a value");
    expect(read(sentenceOf(FILTER, { column: "whole", is: "has a value" }))).toBe("Keep the rows where whole has a value");
    expect(read(sentenceOf(FILTER, { column: "whole", is: "has a value", value: "  " }))).toBe("Keep the rows where whole has a value");
  });

  it("keeps a part in brackets it does not say, with its blanks, for a bench to offer what it would ask", () => {
    expect(sentenceOf(FILTER, { column: "whole", is: "equals" }).at(-1)).toEqual({ run: [{ words: " " }, { blank: "value", holds: "" }], said: false });
    expect(sentenceOf(FILTER, { column: "whole", is: "equals", value: "yes" }).at(-1)).toEqual({ run: [{ words: " " }, { blank: "value", holds: "yes" }], said: true });
  });

  it("says a part in brackets naming several inputs only where each of them holds something, and one naming none always", () => {
    const LINES = "Draw a line of {y}[ and of {and} along {x}][, faint]";
    expect(read(sentenceOf(LINES, { y: "tn", and: "tx", x: "year" }))).toBe("Draw a line of tn and of tx along year, faint");
    expect(read(sentenceOf(LINES, { y: "tn", x: "year" }))).toBe("Draw a line of tn, faint");
  });

  it("leaves a blank out of brackets standing where its input holds nothing, empty: what a step has to be given is never left unsaid", () => {
    expect(sentenceOf(FILTER, { is: "equals", value: "yes" }).slice(0, 2)).toEqual([{ words: "Keep the rows where " }, { blank: "column", holds: "" }]);
  });

  it("begins and ends with a blank, or a part in brackets, as written, with no empty words around it", () => {
    expect(sentenceOf("{text}", { text: "year, value" })).toEqual([{ blank: "text", holds: "year, value" }]);
    expect(sentenceOf("[{a}]{b}", { a: "1", b: "2" })).toEqual([{ run: [{ blank: "a", holds: "1" }], said: true }, { blank: "b", holds: "2" }]);
    expect(sentenceOf("", {})).toEqual([]);
  });

  it("finds an input by a name with hyphens and figures in it, as a blueprint's text writes it", () => {
    expect(read(sentenceOf("Stacked: {a-name} over {b-name}, {x2}", { "a-name": "first", "b-name": "second", x2: "both" }))).toBe("Stacked: first over second, both");
  });

  it("leaves as words a brace or a bracket that names no input or closes nothing, for the test of the site's sentences to find left over", () => {
    expect(sentenceOf("Keep {the rows} where {column", { column: "whole" })).toEqual([{ words: "Keep {the rows} where {column" }]);
    expect(sentenceOf("a ]b[ c [d [{e}] f", { e: "E" })).toEqual([{ words: "a ]b[ c [d " }, { run: [{ blank: "e", holds: "E" }], said: true }, { words: " f" }]);
  });
});
