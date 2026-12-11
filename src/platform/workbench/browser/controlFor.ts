import { el } from "../../browser/el";
import { watchOnScreen } from "../../browser/watchOnScreen";
import { flagOf } from "../../blueprint/flagOf";
import type { Literal } from "../../blueprint/NodeKind";
import { numberSaid } from "../../blueprint/numberSaid";
import type { Resolved } from "../../blueprint/run/resolvedEditor";
import { saidBy } from "../../blueprint/run/saidBy";

/** A control for one value, and how to show it a value it did not set itself. */
export interface Control {
  readonly element: HTMLElement;
  show(value: Literal | undefined): void;
}

export interface ControlOptions {
  /** Small, inside a node; or as a dial on the board, a slider where there is a range. */
  readonly style: "inline" | "dial";
  /** May be left empty, for the node to choose: the choice is then offered as "auto", saying what was chosen. */
  readonly optional?: boolean;
  /** What the node chose, or would start with, where nothing is written. */
  readonly settled?: string;
  /**
   * What a list calls the choice of nothing, where the node does without
   * what it would be told rather than choosing it for itself, and auto would
   * say it chooses: in a sentence, nothing at all, the part it ends read as
   * not said.
   */
  readonly nothing?: string;
  readonly label: string;
  /** Told every value set, and whether the hand that set it is done: a slider still being dragged is not. */
  changed(value: Literal | undefined, done: boolean): void;
}

/**
 * The control that sets one input, as its editor says: a list for a choice,
 * two for a stretch, a box for yes or no, a field for words, and for a number
 * a field — or, on the board, a slider where its range is known, with the
 * value said beside it. Left empty, an input the node may choose for itself
 * says what it chose. What the data says of what it can be — where a
 * column's numbers run — is said to whoever points at it.
 */
export function controlFor(editor: Resolved, value: Literal | undefined, options: ControlOptions): Control {
  const control = made(editor, value, options);
  if (editor.hint) control.element.title = editor.hint;
  return control;
}

/**
 * Two lists of the same values, from one to the other, the stretch they
 * hold written as the two with a space between, as a filter reads it. An end
 * not written stands at the first, or the last, of the list, which keeps the
 * same rows; and the ends are written in the order the list has them — the
 * order the filter compares them in, which its editor gives it — so a
 * stretch chosen backwards is still the stretch, and not one that holds
 * nothing.
 */
function spanFor(editor: Extract<Resolved, { kind: "span" }>, value: Literal | undefined, { changed, label }: ControlOptions): Control {
  const values = editor.choices.map((choice) => choice.value);
  const list = (end: string) => el("select", { "aria-label": `${label}, ${end}` }, ...editor.choices.map((choice) => el("option", { value: choice.value }, choice.label)));
  const [from, to] = [list("from"), list("to")];
  const show = (shown: Literal | undefined) => {
    const [low, high] = String(shown ?? "").split(/[\s,]+/).filter(Boolean);
    from.value = low ?? values[0] ?? "";
    to.value = high ?? values.at(-1) ?? "";
  };
  const told = () => {
    const ends = [from.value, to.value].sort((a, b) => values.indexOf(a) - values.indexOf(b));
    show(ends.join(" "));
    changed(ends.join(" "), true);
  };
  from.addEventListener("change", told);
  to.addEventListener("change", told);
  show(value);
  return { element: el("span", { class: "wb-span" }, from, el("span", { class: "wb-span-to" }, "to"), to), show };
}

/** Whether what is about to be put into a field, or was, comes from elsewhere whole: a paste, or something dropped. */
function pasting(event: Event): boolean {
  return ((event as InputEvent).inputType ?? "").startsWith("insertFrom");
}

/**
 * Hears a hand write into a field, and tells what it holds each time, and
 * whether the hand let go: when it leaves the field, and, in a box of
 * several lines, at each line it ends and around each paste. What is typed
 * on a line is one thing done, which Undo takes back, and a paste another —
 * where a table typed by hand, all of it one thing until the box was left,
 * went whole at a Ctrl+Z meant for its last letter, and the next letter
 * typed took away the Redo that would have brought it back.
 */
function hear(field: HTMLInputElement | HTMLTextAreaElement, several: boolean, tell: (done: boolean) => void): void {
  // Whether what was typed since the hand last let go is told, a step still open, which a paste is not to join.
  let typing = false;
  const told = (done: boolean) => {
    typing = !done;
    tell(done);
  };
  const ended = (event: Event) => ["insertLineBreak", "insertParagraph"].includes((event as InputEvent).inputType) || pasting(event);
  if (several) field.addEventListener("beforeinput", (event) => typing && pasting(event) && told(true));
  field.addEventListener("input", (event) => told(several && ended(event)));
  field.addEventListener("change", () => told(true));
}

/**
 * A box a whole table is pasted into, over the one it holds, which is there
 * to be replaced: chosen whole whenever it is reached, until a hand writes
 * in it, so that a paste takes its place however often the reader goes off
 * to copy one and comes back — reached by a press too, where a browser
 * would leave the caret where the press let go, unless the hand drew a
 * choice of its own — and cleared at a press, the keyboard left in it for
 * the paste. What a hand wrote is its own, where a press leaves the caret:
 * whatever the box holds but what it was last given to show, the page's
 * table or one Undo or Reset brought back. Empty, it holds nothing, which
 * is what it tells; where nothing is written, it shows what the node reads
 * there, which it would otherwise read unseen. A table is no prose: none of
 * its words is marked as misspelt, and each line of the box is a row,
 * however long, so that a line named by its number is the line counted.
 */
function pastedFor(lines: number, value: Literal | undefined, { changed, label, settled }: ControlOptions): Control {
  const box = el("textarea", { rows: lines, wrap: "off", spellcheck: "false", "aria-label": label });
  const clear = el("button", { type: "button", class: "wb-clear", title: "Empty it, to paste your own in its place", "aria-label": `Clear ${label}` }, "Clear");
  const whole = () => box.setSelectionRange(0, box.value.length);
  // What the box was last given to show, which no hand wrote there; and whether the press now on it is the one that gives it the keyboard, which a browser ends by putting the caret where it let go.
  let given: string | undefined;
  let reaching = false;
  const own = () => box.value !== given;
  box.addEventListener("mousedown", () => {
    reaching = !own() && box.ownerDocument.activeElement !== box;
  });
  box.addEventListener("focus", () => {
    if (!own()) whole();
  });
  box.addEventListener("mouseup", (event) => {
    const reached = reaching;
    reaching = false;
    const drawn = box.selectionStart !== box.selectionEnd && box.selectionEnd - box.selectionStart < box.value.length;
    if (!reached || drawn) return;
    event.preventDefault();
    whole();
  });
  const tell = (done: boolean) => {
    clear.disabled = box.value === "";
    changed(box.value, done);
  };
  hear(box, true, tell);
  clear.addEventListener("click", () => {
    box.value = "";
    // The keyboard in the box before the blueprint changes: a field a hand is typing in is not built again under it.
    box.focus();
    tell(true);
  });
  const show = (shown: Literal | undefined) => {
    const written = shown === undefined ? (settled ?? "") : String(shown);
    // As in any field for words: the same words written again under a hand typing would put the caret at their end.
    if (box.value !== written) {
      box.value = written;
      given = written;
    }
    clear.disabled = box.value === "";
  };
  show(value);
  return { element: el("span", { class: "wb-pasted" }, box, clear), show };
}

function made(editor: Resolved, value: Literal | undefined, options: ControlOptions): Control {
  const { changed, label } = options;
  if (editor.kind === "span") return spanFor(editor, value, options);
  if (editor.kind === "choice") {
    const auto = options.optional ? [el("option", { value: "" }, options.nothing ?? (options.settled ? `auto: ${options.settled}` : "auto"))] : [];
    const select = el("select", { "aria-label": label }, ...auto, ...editor.choices.map((choice) => el("option", { value: choice.value }, choice.label)));
    select.addEventListener("change", () => changed(select.value === "" ? undefined : select.value, true));
    const show = (shown: Literal | undefined) => {
      select.value = shown === undefined ? "" : String(shown);
    };
    show(value);
    return { element: select, show };
  }
  if (editor.kind === "flag") {
    const box = el("input", { type: "checkbox", "aria-label": label });
    box.addEventListener("change", () => changed(box.checked, true));
    const show = (shown: Literal | undefined) => {
      // Ticked where a run hands yes on: a dial typed 1 while it turned nothing, then wired in here, draws what yes draws.
      box.checked = flagOf(shown) === true;
    };
    show(value);
    return { element: box, show };
  }
  if (editor.kind === "number" && options.style === "dial" && editor.min !== undefined && editor.max !== undefined) {
    const [min, max] = [editor.min, editor.max];
    const slider = el("input", { type: "range", min, max, step: editor.step ?? "any", "aria-label": label });
    const said = el("output");
    const play = el("button", { type: "button", class: "wb-play", title: `Play ${label} from where it is to its end`, "aria-label": `Play ${label}` }, "▶");
    const say = (shown: number) => {
      said.textContent = editor.show ? editor.show(shown) : String(shown);
    };
    // What the dial holds, as far as the slider knows: the value it was last shown, or the last it told.
    let holds: number | undefined;
    const set = (next: number, done: boolean) => {
      slider.value = String(next);
      say(next);
      holds = next;
      changed(next, done);
    };
    let playing: { readonly timer: ReturnType<typeof setInterval>; readonly watched: ReturnType<typeof watchOnScreen> } | null = null;
    const stop = () => {
      if (playing !== null) {
        clearInterval(playing.timer);
        playing.watched.stop();
      }
      playing = null;
      play.textContent = "▶";
      play.setAttribute("aria-label", `Play ${label}`);
    };
    // Played from where it stands to its end, or from its start when it is at the end, in about ten seconds however long the range.
    play.addEventListener("click", () => {
      // Paused, it is let go of where it stands, as a hand lets go of the slider: what it played is one step for Undo, and what is done next another.
      if (playing !== null) {
        stop();
        return changed(Number(slider.value), true);
      }
      const step = editor.step ?? (max - min) / 100;
      const steps = Math.max(1, Math.round((max - min) / step));
      if (Number(slider.value) >= max) set(min, false);
      play.textContent = "❚❚";
      play.setAttribute("aria-label", `Pause ${label}`);
      // Only on screen, as whatever moves on a page: each step runs the blueprint again, so with all of its bench scrolled away it waits where it stands, and goes on once it is back. The bench, not the dial: a reader scrolled from the board to the canvas watches the dial's own node there take each step.
      const watched = watchOnScreen(slider.closest("[data-bench]") ?? slider);
      const timer = setInterval(() => {
        if (slider.isConnected && !watched.onScreen()) return;
        const next = Math.min(max, Number(slider.value) + step);
        if (!slider.isConnected || next >= max) {
          stop();
          if (slider.isConnected) set(max, true);
          return;
        }
        set(next, false);
      }, Math.min(600, Math.max(80, 10000 / steps)));
      playing = { timer, watched };
    });
    slider.addEventListener("input", () => {
      stop();
      set(Number(slider.value), false);
    });
    slider.addEventListener("change", () => changed(Number(slider.value), true));
    const show = (shown: Literal | undefined) => {
      // Shown another value than it played, the dial was set otherwise — typed on the canvas, Undo, Reset — and holds what the reader chose: played on, from where it stood, it would write over it.
      if (playing !== null) {
        if (Number(shown) === holds) return;
        stop();
      }
      if (shown === undefined) return;
      holds = Number(shown);
      slider.value = String(shown);
      say(Number(shown));
    };
    show(value);
    return { element: el("span", { class: "wb-slider" }, play, slider, said), show };
  }
  if (editor.kind === "number") {
    // Left empty, it says what the node chooses there, or else where its numbers run: a finger cannot point at it to be told.
    const runs = editor.min !== undefined && editor.max !== undefined ? `${numberSaid(editor.min)} to ${numberSaid(editor.max)}` : "";
    const field = el("input", { type: "number", step: editor.step ?? "any", min: editor.min, max: editor.max, placeholder: options.settled || runs, "aria-label": label });
    field.addEventListener("input", () => {
      if (field.value === "" || Number.isFinite(field.valueAsNumber)) changed(field.value === "" ? undefined : field.valueAsNumber, false);
    });
    field.addEventListener("change", () => changed(field.value === "" ? undefined : field.valueAsNumber, true));
    const show = (shown: Literal | undefined) => {
      // A field a hand is in keeps what it typed, which is read as what is shown — 2.50 as 2.5 — unless another value is shown: Undo took the typing back.
      const held = field.value === "" ? undefined : field.valueAsNumber;
      if (field.ownerDocument.activeElement === field && held === (shown === undefined ? undefined : Number(shown))) return;
      field.value = shown === undefined ? "" : String(shown);
    };
    show(value);
    return { element: field, show };
  }
  if (editor.kind === "text" && editor.pasted) return pastedFor(editor.lines ?? 5, value, options);
  const lines = editor.kind === "text" ? (editor.lines ?? 1) : 1;
  const field = lines > 1 ? el("textarea", { rows: lines, spellcheck: false, "aria-label": label }) : el("input", { type: "text", spellcheck: false, placeholder: options.settled ?? "", "aria-label": label });
  hear(field, lines > 1, (done) => changed(field.value === "" && options.optional ? undefined : field.value, done));
  const show = (shown: Literal | undefined) => {
    // In a field of one line, words written on several are shown on one, as the board says them: a browser runs the words either side of a line break together, and a hand writing there would keep them so.
    const written = shown === undefined ? "" : saidBy(editor, shown);
    // Written again under a hand typing, the same words would put the caret at their end; other words are what Undo brought back.
    if (field.value !== written) field.value = written;
  };
  show(value);
  return { element: field, show };
}
