import { describe, expect, it } from "vitest";
import type { Feature } from "./Feature";
import type { Vocabulary } from "./Vocabulary";
import { wordsOf } from "./wordsOf";

const noun = (one: string): Vocabulary["node"] => ({ a: `a ${one}`, one, many: `${one}s` });
const words = (node: string): Vocabulary => ({
  node: noun(node),
  input: noun("setting"),
  output: noun("answer"),
  pin: noun("dot"),
  wire: { ...noun("connection"), verb: "connect", done: "connected", from: "to", into: "to", outOf: "from" },
  dial: { ...noun("setting"), verb: "set", does: "sets", done: "set" },
  canvas: { one: "drawing", the: "the drawing", on: "in the drawing" },
  board: { one: "answers", the: "the answers", on: "among the answers" },
  plainTitles: true,
});

describe("the words the workbench says the parts of a blueprint in, when a feature brings others", () => {
  const boxes = words("box");
  const blocks = words("block");
  const features: Feature[] = [{ name: "none" }, { name: "boxes", words: { boxes } }, { name: "blocks", words: { blocks } }];

  it("are none while no flag that asks for them is on: the workbench keeps its own", () => {
    expect(wordsOf(features, () => false)).toBeUndefined();
    expect(wordsOf(features, (flag) => flag === "none")).toBeUndefined();
  });

  it("are the ones whose flag is on", () => {
    expect(wordsOf(features, (flag) => flag === "blocks")).toBe(blocks);
  });

  it("are the first installed, where two are asked for at once", () => {
    expect(wordsOf(features, () => true)).toBe(boxes);
  });
});
