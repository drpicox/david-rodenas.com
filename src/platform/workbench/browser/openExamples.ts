import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import type { Example } from "../../blueprint/examplesOf";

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
 * under it hears, as every panel over a bench closes; closed, whichever way,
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
  const head = el("p", { class: "wb-yours-head" }, "Yours, begun with New and kept in this browser:");
  const close = el("button", { type: "button", class: "wb-help-close", "aria-label": "Close" }, "✕");
  const lead = el("p", {}, "Open one of the page's blueprints here. Your changes to each are kept apart, and ● marks those you changed; Reset goes back to the one open.");
  const panel = el("div", { class: "wb-examples", role: "dialog", "aria-label": "The page's blueprints" }, close, lead, list);
  const back = keyboardBack(host.ownerDocument);
  let shown = true;
  const shut = () => {
    if (!shown) return;
    shown = false;
    back(panel);
    panel.remove();
    closed();
  };
  close.addEventListener("click", shut);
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
    const row = el("li", {});
    const tools = el("span", { class: "wb-yours-tools" });
    const withTools = () => {
      const rename = el("button", { type: "button", class: "wb-yours-rename", title: "Give it another name", "aria-label": `Rename ${example.title}` }, "✎");
      const ask = el("button", { type: "button", class: "wb-throw", title: "Throw it away for good, once asked again", "aria-label": `Throw away ${example.title}` }, "Throw away");
      rename.addEventListener("click", renaming);
      ask.addEventListener("click", asking);
      tools.replaceChildren(rename, ask);
      return ask;
    };
    const drawn = () => {
      row.replaceChildren(choice(example, false), tools);
      withTools();
    };
    /** Its name written over where it stands, chosen whole: Enter, or leaving it, keeps what was typed; Escape, which the list does not hear, leaves it. */
    function renaming(): void {
      const field = el("input", { type: "text", class: "wb-name", value: example.title, "aria-label": `A new name for ${example.title}` });
      let ended = false;
      const end = (keep: boolean) => {
        if (ended) return;
        ended = true;
        if (keep) yours.rename(example, field.value);
        drawn();
        row.querySelector("button")?.focus();
      };
      field.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        end(event.key === "Enter");
      });
      field.addEventListener("blur", () => end(true));
      row.firstElementChild?.replaceWith(field);
      field.focus();
      field.select();
    }
    /** Asked again, since nothing brings it back: the keyboard on keeping it. */
    function asking(): void {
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
    drawn();
    return row;
  }

  host.append(panel);
  panel.querySelector<HTMLButtonElement>("li > button:not(.current)")?.focus();
  return shut;
}
