import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import type { Kit } from "../../blueprint/kitOf";
import { parseBlueprint } from "../../blueprint/parseBlueprint";
import { workbenchSaid } from "../workbenchSaid";

/** What was typed into the text and not applied, and the text it was typed over: what the bench keeps of it, said here in the panel's own words, as it needs nothing of the blueprint open. */
type Draft = { readonly typed: string; readonly over: string };

/** What the text shows: the blueprint's text, or what was typed into it before and not applied, said so. */
export interface TextShown {
  readonly text: string;
  readonly draft: Draft | null;
  readonly kit: Kit;
}

/** What the text asks of the bench: to write the blueprint as it says, and to keep what was typed into it, or nothing. */
export interface TextHands {
  applied(text: string): void;
  kept(draft: Draft | null): void;
}

/**
 * The blueprint as text, to read, to copy, or to write by hand: one node a
 * line, `name = kind input: value`, a value that names a node being a wire
 * from it. What cannot be read is said by its line as it is typed; applying
 * keeps every line that can be. Close, or Escape pressed anywhere in it,
 * closes it applying nothing, as every panel over a bench closes — but what
 * was typed is kept, and shown again in its place the next time, said to be
 * not applied yet, for a panel put away by Escape is not words thrown away:
 * only Throw away does that, which shows the blueprint's text again. Closed,
 * whichever way, it gives the keyboard back to where it was, and says so.
 */
export function openTextPanel(host: HTMLElement, shown: TextShown, hands: TextHands, closed: () => void = () => {}): () => void {
  const area = el("textarea", { class: "wb-text-area", spellcheck: false, "aria-label": "The blueprint as text", rows: 14 });
  area.value = shown.draft?.typed ?? shown.text;
  /** The text what is typed was typed over: as the blueprint was when the typing began. */
  let over = shown.draft?.over ?? shown.text;
  const note = el("p", { class: "wb-text-help wb-text-draft", "aria-live": "polite" }, shown.draft ? workbenchSaid.draft(shown.draft.over !== shown.text) : "");
  note.hidden = !shown.draft;
  const problems = el("ul", { class: "wb-problems", "aria-live": "polite" });
  const apply = el("button", { type: "button", class: "wb-apply" }, "Apply");
  const away = el("button", { type: "button", title: "Throw away what was typed, and show the blueprint's text again" }, "Throw away");
  const cancel = el("button", { type: "button" }, "Close");
  const copy = el("button", { type: "button" }, "Copy");
  const panel = el(
    "div",
    { class: "wb-text", role: "dialog", "aria-label": "The blueprint as text" },
    el("p", { class: "wb-text-help" }, "One node a line: ", el("code", {}, 'name = kind "Title" input: value'), ". A value that names another node, or name.output, is a wire from it; @ x y says where it stands."),
    note,
    area,
    problems,
    el("div", { class: "wb-text-buttons" }, apply, copy, away, cancel),
  );
  const typed = () => area.value !== shown.text;
  const check = () => {
    const read = parseBlueprint(area.value, shown.kit);
    problems.replaceChildren(...read.problems.map((problem) => el("li", {}, `line ${problem.line}: ${problem.message}`)));
    away.disabled = !typed();
  };
  const back = keyboardBack(host.ownerDocument);
  let open = true;
  const close = (keep = true) => {
    if (!open) return;
    open = false;
    back(panel);
    panel.remove();
    hands.kept(keep && typed() ? { typed: area.value, over } : null);
    closed();
  };
  area.addEventListener("input", check);
  // What is typed is the text's: the bench under it has keys of its own.
  area.addEventListener("keydown", (event) => {
    event.stopPropagation();
    if (event.key === "Escape") close();
  });
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    event.preventDefault();
    close();
  });
  apply.addEventListener("click", () => {
    close(false);
    hands.applied(area.value);
  });
  away.addEventListener("click", () => {
    area.value = shown.text;
    over = shown.text;
    note.hidden = true;
    hands.kept(null);
    check();
    area.focus();
  });
  cancel.addEventListener("click", () => close());
  copy.addEventListener("click", () => {
    void navigator.clipboard?.writeText(area.value).then(() => {
      copy.textContent = "Copied";
    });
  });
  host.append(panel);
  check();
  area.focus();
  return () => close();
}
