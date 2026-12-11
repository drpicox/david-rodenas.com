import type { InputPin, Painting } from "../NodeKind";
import { oneLine } from "../oneLine";

/**
 * Words of a reader's own to stand under a picture, its caption: what David
 * asked of the blueprints, words that can be shown on the pictures. Every
 * picture the frame owns takes them, as the last of its inputs, so that the
 * first is still the one a step put in after a table is wired into, and
 * they stand under what the picture is drawn from, on the node and in the
 * text; and none asks for them. The input and what a picture does with what
 * it is handed are one thing, kept in one place, so that every picture does
 * the same with it.
 */
export const CAPTION = {
  /** Written by hand in a field of one line, a node's row high, since a caption is a sentence or two; and never put on the board as a dial, which no one would turn. */
  pin: { name: "caption", label: "caption", type: "text", optional: true, editor: { kind: "text" }, hint: "words of your own, said under the picture", dial: false } satisfies InputPin as InputPin,
  /**
   * A picture with the words it was handed to say under it, where it was
   * handed some: on one line, as the field they are written in shows them,
   * though the text, or a link, wrote them on several, and without the room
   * around them, which says nothing. Handed none, or only room, it is the
   * picture as it was.
   */
  under(painting: Painting, handed: unknown): Painting {
    const words = handed === undefined || handed === null ? "" : oneLine(String(handed)).trim();
    return words === "" ? painting : { ...painting, words };
  },
};
