import { el } from "../../browser/el";
import { statusOf } from "../said/statusOf";
import { type WorkbenchSaid, workbenchSaid } from "../said/workbenchSaid";

/** What the line says, but for what is under the pointer, which it is told apart. */
type Said = Omit<Parameters<typeof statusOf>[0], "pointed">;

/**
 * Words on one end of the line, whole in its title where the line has no room
 * for them: written only when they change, so a line read aloud as it changes
 * is not read again for nothing; or when they are said again, the same words,
 * which are then written with a space after them, or without the one they
 * had, so that they change, and are read aloud again.
 */
function write(end: HTMLElement, words: string, again = false): void {
  if (end.title === words && !again) return;
  end.textContent = again && end.textContent === words ? `${words}\u00a0` : words;
  end.title = words;
}

/**
 * The line along the top of the canvas, as statusOf has it: on its left what
 * a hand is in the middle of, or what was just done or refused, or how to
 * begin; on its right, apart, what is under the pointer. What happened is
 * read aloud as it changes; what is under the pointer is not, or every move
 * of a hand would be.
 */
export class SignLineView {
  private readonly said = el("p", { class: "wb-status", "aria-live": "polite" });
  private readonly pointed = el("p", { class: "wb-pointed" });
  readonly element = el("div", { class: "wb-signs" }, this.said, this.pointed);
  private last: Said = { told: "", guide: null, chosen: null, fingers: false, focused: false };
  private pointerSaid: string | null = null;
  /** How many things the bench had said when it was last shown. */
  private tellings = 0;

  /** Saying how to begin from the moment it is drawn: never a blank bar over the canvas. */
  constructor(private readonly phrases: WorkbenchSaid = workbenchSaid) {
    this.show(this.last);
  }

  /** What there is to say, and how many things the bench has said by now: one more, the same words again, is read aloud again, unless a hand's words stand over them. */
  show(said: Said, tellings = this.tellings): void {
    const again = tellings !== this.tellings && said.told !== "" && said.guide === null;
    this.tellings = tellings;
    this.last = said;
    const status = statusOf({ ...said, pointed: this.pointerSaid }, this.phrases);
    write(this.said, status.said, again);
    this.said.classList.toggle("resting", status.resting);
    write(this.pointed, status.pointed);
  }

  /** What is under the pointer, said beside what was done; nothing, once the pointer has gone. */
  point(words: string | null): void {
    this.pointerSaid = words;
    this.show(this.last);
  }
}
