import type { NodeKind } from "../NodeKind";

/**
 * Words standing on the canvas, for whoever reads the blueprint next: what
 * it is for, what to try. Nothing flows through it; its words, put under no
 * picture, are what the board shows of it, where the blueprint has it among
 * the pictures, as David asked, words on the blueprint being made — line by
 * line, as its box of several lines holds them, without the room around
 * them, which says nothing; a note of no words paints nothing.
 */
export const noteNode: NodeKind = {
  name: "note",
  title: "Note",
  role: "note",
  shelf: "Notes",
  // A reader who types caption into the menu, to put words under a picture, finds the note, and is told where those go.
  summary: "Words on the canvas, and on the board among the pictures, for whoever reads the blueprint next; a picture's own go in its caption, the last of its inputs.",
  words: ["comment", "annotation", "label", "text", "explain"],
  plain: { summary: "Words in the drawing, and among the answers, for whoever reads the blueprint next; a picture's own go in its caption, the last of its settings." },
  inputs: [{ name: "text", label: "", type: "text", initial: "", editor: { kind: "text", lines: 4 }, dial: false }],
  outputs: [],
  run: (inputs) => {
    const words = String(inputs["text"] ?? "").trim();
    return words === "" ? { said: "" } : { said: "", painting: { html: "", words } };
  },
};
