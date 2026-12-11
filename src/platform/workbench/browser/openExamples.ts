import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import { dismissible } from "./dismissible";
import type { Example } from "../../blueprint/text/examplesOf";

/** What a bench does with the blueprints the reader began, which are listed apart from the page's: which they are, and how one is renamed, or thrown away. */
export interface OwnBlueprints {
  isYours(example: Example): boolean;
  rename(example: Example, title: string): void;
  throwAway(example: Example): void;
}

/**
 * The page's blueprints, each by its title and the start of what it is
 * about, the one open marked, and ● after the title of each the reader
 * changed, which the bench knows: so that a version of their own, kept in
 * their browser from another day, is not taken for the page's. Before them,
 * apart, those the reader began, which are theirs from the first and the
 * likeliest to be looked for, where the page's run to twenty: each with a
 * pen ✎ that renames it where it stands, and a way to throw it away that
 * asks once more, since nothing brings it back. The one chosen is handed
 * over, and the panel closes, giving the keyboard back to where it was. Its
 * ✕ closes it choosing none, and so does Escape pressed in it, which nothing
 * under it hears, as every panel over a bench closes, a press anywhere else,
 * and an Escape nothing else answered (`dismissible`); closed, whichever way,
 * it says so. Returns how to close it without choosing.
 *
 * @param mine whether the reader changed one, which ● marks
 * @param yours which the reader began, and what is done with them: where a bench says nothing of them, every blueprint is listed as the page's
 */
export function openExamples(
  host: HTMLElement,
  examples: readonly Example[],
  open: Example,
  take: (example: Example) => void,
  closed: () => void = () => {},
  mine: (example: Example) => boolean = () => false,
  yours?: OwnBlueprints,
): () => void {
  const list = el("ul", {});
  const theirs = el("ul", { class: "wb-yours" });
  const head = el("p", { class: "wb-yours-head" }, "Yours, kept in this browser:");
  const close = el("button", { type: "button", class: "wb-help-close", "aria-label": "Close" }, "✕");
  const lead = el("p", {}, "Open one of the page's blueprints here. Your changes to each are kept apart, and ● marks those you changed; Reset goes back to the one open.");
  const panel = el("div", { class: "wb-examples", role: "dialog", "aria-label": "Blueprints to open here" }, close, lead, list);
  const back = keyboardBack(host.ownerDocument);
  let shown = true;
  const shut = () => {
    if (!shown) return;
    shown = false;
    stop();
    back(panel);
    panel.remove();
    closed();
  };
  const stop = dismissible(panel, shut);
  close.addEventListener("click", shut);
  /** What waits for a press on the panel to be over, and for the click it makes: drawn sooner, it could move what was pressed from under it. */
  const waiting: (() => void)[] = [];
  let pressed = false;
  // Let go of wherever it is let go of, on the panel or off it.
  const ends = ["pointerup", "pointercancel"];
  const released = () => {
    pressed = false;
    for (const end of ends) host.ownerDocument.removeEventListener(end, released);
    for (const run of waiting.splice(0)) setTimeout(run);
  };
  panel.addEventListener("pointerdown", () => {
    pressed = true;
    for (const end of ends) host.ownerDocument.addEventListener(end, released);
  });
  const afterAnyPress = (run: () => void) => (pressed ? waiting.push(run) : setTimeout(run));
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    event.preventDefault();
    shut();
  });
  const choice = (example: Example, marked: boolean) => {
    const choose = el(
      "button",
      // Its place among those the bench leafs through, which a display numbers it by: the reader's own come first here, and after the page's there.
      { type: "button", class: example === open ? "current" : undefined, "data-n": String(examples.indexOf(example) + 1).padStart(2, "0") },
      el("strong", {}, example.title),
      // Said as what it means, not as a black circle, to whoever hears the list read aloud.
      marked && el("em", { class: "wb-mine", role: "img", "aria-label": "yours", title: "Yours: you changed it, and this browser keeps it so. Reset, with it open, goes back to the page's own." }, "●"),
      example.about ? el("span", {}, example.about) : "",
    );
    choose.addEventListener("click", () => {
      shut();
      take(example);
    });
    return choose;
  };
  for (const example of examples) {
    if (yours?.isYours(example)) theirs.append(theirsOf(example, yours));
    else list.append(el("li", {}, choice(example, mine(example))));
  }
  if (theirs.childElementCount > 0) lead.before(head, theirs);

  /** One the reader began: its name, which opens it, written over in place by the pen, and thrown away once asked again. */
  function theirsOf(example: Example, yours: OwnBlueprints): HTMLElement {
    // The same two each time, where they stand: a press that leaves the field a name is being written in lands on the button pressed, which is still there.
    const rename = el("button", { type: "button", class: "wb-yours-rename", title: "Give it another name" }, "✎");
    const ask = el("button", { type: "button", class: "wb-throw", title: "Throw it away for good, once asked again" }, "Throw away");
    rename.addEventListener("click", renaming);
    ask.addEventListener("click", asking);
    /** The two named for the name it has now. */
    const named = () => {
      rename.setAttribute("aria-label", `Rename ${example.title}`);
      ask.setAttribute("aria-label", `Throw away ${example.title}`);
    };
    const tools = el("span", { class: "wb-yours-tools" });
    const withTools = () => {
      named();
      tools.replaceChildren(rename, ask);
      return ask;
    };
    const row = el("li", {}, choice(example, false), tools);
    withTools();
    /** Ends the name being written, if one is, keeping what was typed: before the pen or Throw away, pressed while it is, do what they do. */
    let writing: (() => void) | null = null;
    /** Its name written over where it stands, chosen whole: Enter, or leaving it, keeps what was typed; Escape, which the list does not hear, leaves it. */
    function renaming(): void {
      writing?.();
      const field = el("input", { type: "text", class: "wb-name", value: example.title, "aria-label": `A new name for ${example.title}` });
      let ended = false;
      /** @param back whether the keyboard goes back to its name: not where the field was left for something else, which has the keyboard now */
      const end = (keep: boolean, back = false) => {
        if (ended) return;
        ended = true;
        writing = null;
        if (keep) yours.rename(example, field.value);
        const name = choice(example, false);
        field.replaceWith(name);
        named();
        if (back) name.focus();
      };
      writing = () => end(true);
      field.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        end(event.key === "Enter", true);
      });
      // Left, perhaps for the pen or Throw away beside it, which its name drawn back, taller or shorter than the field, would move from under the press.
      field.addEventListener("blur", () => afterAnyPress(() => end(true)));
      row.firstElementChild?.replaceWith(field);
      field.focus();
      field.select();
    }
    /** Asked again, since nothing brings it back: the keyboard on keeping it. */
    function asking(): void {
      writing?.();
      const yes = el("button", { type: "button", class: "wb-throw-yes" }, "Throw it away");
      const no = el("button", { type: "button", class: "wb-keep" }, "Keep it");
      yes.addEventListener("click", () => {
        yours.throwAway(example);
        row.remove();
        if (theirs.childElementCount === 0) {
          head.remove();
          theirs.remove();
        }
        panel.querySelector<HTMLButtonElement>("li > button:not(.current)")?.focus();
      });
      no.addEventListener("click", () => {
        row.classList.remove("asking");
        withTools().focus();
      });
      row.classList.add("asking");
      tools.replaceChildren(el("span", { class: "wb-ask" }, `Throw ${example.title} away for good?`), yes, no);
      no.focus();
    }
    return row;
  }

  host.append(panel);
  panel.querySelector<HTMLButtonElement>("li > button:not(.current)")?.focus();
  return shut;
}
