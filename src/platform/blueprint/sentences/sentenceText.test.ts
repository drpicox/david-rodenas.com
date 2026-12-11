import { describe, expect, it } from "vitest";
import { sentenceText } from "./sentenceText";

describe("a sentence as it reads", () => {
  it("is its words, what each blank holds, and each part in brackets that is said; one that is not says nothing", () => {
    expect(
      sentenceText([
        { words: "Keep the rows where " },
        { blank: "column", holds: "whole" },
        { words: " " },
        { blank: "is", holds: "has a value" },
        { run: [{ words: " " }, { blank: "value", holds: "" }], said: false },
        { run: [{ words: ", faint" }], said: true },
      ]),
    ).toBe("Keep the rows where whole has a value, faint");
    expect(sentenceText([])).toBe("");
  });
});
