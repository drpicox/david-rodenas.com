import { describe, expect, it } from "vitest";
import { coreNodes } from "./coreNodes";
import { coreTypes } from "./coreTypes";
import { kitOf } from "./kitOf";
import { CAPTION } from "./nodes/CAPTION";
import { dialNode } from "./nodes/dialNode";
import { noteNode } from "./nodes/noteNode";

describe("the nodes every blueprint has", () => {
  it("are all found by name, none two by one", () => {
    expect(() => kitOf(coreNodes, coreTypes)).not.toThrow();
  });

  it("each take and give only what flows along the wires there are", () => {
    const types = new Set(coreTypes.map((type) => type.name));
    const strange = coreNodes.flatMap((kind) => [...kind.inputs, ...kind.outputs].filter((pin) => !types.has(pin.type)).map((pin) => `${kind.name}.${pin.name}: ${pin.type}`));
    expect(strange).toEqual([]);
  });

  it("each say in a line what they do, for the menu", () => {
    expect(coreNodes.filter((kind) => kind.summary.length < 20).map((kind) => kind.name)).toEqual([]);
  });

  /** What David asked of the blueprints, words to be shown on the pictures: every picture the frame owns takes them, last, as an input a reader may leave empty. */
  it("each, where it paints a picture, take words of a reader's own to say under it, its caption: last, written by hand, and never asked for", () => {
    const pictures = coreNodes.filter((kind) => kind.role === "paint");
    expect(pictures.map((kind) => kind.name)).toEqual(["bars", "lines", "scatter", "heatmap", "show-table", "readout"]);
    expect(pictures.filter((kind) => kind.inputs.at(-1) !== CAPTION.pin).map((kind) => kind.name)).toEqual([]);
    expect([CAPTION.pin.type, CAPTION.pin.optional, CAPTION.pin.editor]).toEqual(["text", true, { kind: "text" }]);
  });

  /** The review of the words a reader puts on a blueprint found the number with two rows of words, what it is and its caption, and nothing telling them apart. */
  it("say, where a reader points at a number's rows of words, which is which: what it is, said small with the number, and its caption, words of the reader's own under it", () => {
    const hintOf = (name: string) => coreNodes.find((kind) => kind.name === "readout")?.inputs.find((pin) => pin.name === name)?.hint ?? "";
    expect([hintOf("about"), hintOf("caption")]).toEqual([expect.stringMatching(/^what the number is, said small under it.*caption/), CAPTION.pin.hint]);
  });

  it("pick a column only of an input of their own that takes a table", () => {
    const astray = coreNodes.flatMap((kind) =>
      kind.inputs.flatMap((pin) => (typeof pin.editor === "object" && pin.editor.kind === "column" && kind.inputs.find((other) => other.name === (pin.editor as { of: string }).of)?.type !== "table" ? [`${kind.name}.${pin.name}`] : [])),
    );
    expect(astray).toEqual([]);
  });
});

describe("a dial, and a note", () => {
  it("a dial gives whatever it holds", () => {
    expect(dialNode.run({ value: 25 }, { read: () => "" }).outputs).toEqual({ value: 25 });
  });

  /** What David asked of the blueprints: words that can be put on the blueprint being made, for whoever reads it next. */
  it("a note gives nothing to wire, says nothing at its foot, and paints its words, as they were written, for the board: no picture, and nothing where it holds no words", () => {
    const read = () => "";
    expect(noteNode.run({ text: "  Try another station.\nThe line: the whole years.\n" }, { read })).toEqual({ said: "", painting: { html: "", words: "Try another station.\nThe line: the whole years." } });
    expect([noteNode.run({ text: " \n" }, { read }), noteNode.run({ text: "" }, { read })]).toEqual([{ said: "" }, { said: "" }]);
    expect(noteNode.outputs).toEqual([]);
  });
});
