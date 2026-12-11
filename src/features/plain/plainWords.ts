import type { Vocabulary } from "../../platform/plugin/Vocabulary";

/**
 * The parts of a blueprint in the words of someone who has never wired
 * anything, as David asked for them: a box, its settings, its answers, the
 * connections between them and the drawing they stand in. The board is
 * where the answers are, and a dial on it is a setting too, set by hand; in
 * the drawing, where a box's settings take connections, it is the box it
 * stands in, which takes none: a Setting box, as the kind is called there.
 */
export const plainWords: Vocabulary = {
  node: { a: "a box", one: "box", many: "boxes" },
  input: { a: "a setting", one: "setting", many: "settings" },
  output: { a: "an answer", one: "answer", many: "answers" },
  pin: { a: "a dot", one: "dot", many: "dots" },
  wire: { a: "a connection", one: "connection", many: "connections", verb: "connect", done: "connected", from: "to", into: "to", outOf: "from" },
  dial: { a: "a setting", one: "setting", many: "settings", verb: "change", does: "sets", done: "set", asNode: "a Setting box" },
  canvas: { one: "drawing", the: "the drawing", on: "in the drawing" },
  board: { one: "answers", the: "the answers", on: "among the answers" },
  plainTitles: true,
};
