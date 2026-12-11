import type { NodeKind } from "../NodeKind";
import { CAPTION } from "./CAPTION";

/**
 * Words standing on the canvas, for whoever reads the blueprint next: what
 * it is for, what to try. Nothing flows through it; its words, put under no
 * picture, are what the board shows of it, where the blueprint has it among
 * the pictures, as David asked, words on the blueprint being made.
 */
export const noteNode: NodeKind = {
  name: "note",
  title: "Note",
  role: "note",
  shelf: "Notes",
  summary: "Words on the canvas, and on the board among the pictures, for whoever reads the blueprint next.",
  words: ["comment", "annotation", "label", "text", "explain"],
  plain: { summary: "Words in the drawing, and among the answers, for whoever reads the blueprint next." },
  inputs: [{ name: "text", label: "", type: "text", initial: "", editor: { kind: "text", lines: 4 } }],
  outputs: [],
  run: (inputs) => {
    const painting = CAPTION.under({ html: "" }, inputs["text"]);
    return painting.words === undefined ? { said: "" } : { said: "", painting };
  },
};
