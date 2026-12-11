import type { Vocabulary } from "../../platform/plugin/Vocabulary";

/**
 * The parts of a blueprint in the display's own words, as its help says
 * them: modules, the ports at their ends, and the conduits between them,
 * which feed what they run into; drawn on a schematic. Its inputs and
 * outputs, its dials and its board are the canvas's. The blueprint open
 * says what was done in them, so that Undo names a step as the display's
 * own line does.
 */
export const lcarsWords: Vocabulary = {
  node: { a: "a module", one: "module", many: "modules" },
  input: { a: "an input", one: "input", many: "inputs" },
  output: { a: "an output", one: "output", many: "outputs" },
  pin: { a: "a port", one: "port", many: "ports" },
  wire: { a: "a conduit", one: "conduit", many: "conduits", verb: "feed", done: "fed", from: "from", into: "into", outOf: "out of" },
  dial: { a: "a dial", one: "dial", many: "dials", verb: "turn", does: "turns", done: "turned" },
  canvas: { one: "schematic", the: "the schematic", on: "on the schematic" },
  board: { one: "board", the: "the board", on: "on the board" },
};
