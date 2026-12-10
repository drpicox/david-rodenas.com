import type { InputPin, Painting } from "../NodeKind";

/**
 * Words of a reader's own to stand under a picture, its caption: what David
 * asked of the blueprints, words that can be shown on the pictures. Every
 * picture the frame owns takes them, as the last of its inputs, so that it
 * never moves a pin a wire already finds; and none asks for them. The input
 * and what a picture does with what it is handed are one thing, kept in one
 * place, so that every picture does the same with it.
 */
export const CAPTION = {
  /** Written by hand in a field of one line, a node's row high, since a caption is a sentence or two. */
  pin: { name: "caption", label: "caption", type: "text", optional: true, editor: { kind: "text" }, hint: "words of your own, said under the picture" } satisfies InputPin as InputPin,
  /**
   * A picture with the words it was handed to say under it, where it was
   * handed some: as they were written, lines and all, without the room
   * around them, which says nothing; a figure wired in, as words. Handed none,
   * or only room, it is the picture as it was.
   */
  under(painting: Painting, handed: unknown): Painting {
    const words = handed === undefined || handed === null ? "" : String(handed).trim();
    return words === "" ? painting : { ...painting, words };
  },
};
