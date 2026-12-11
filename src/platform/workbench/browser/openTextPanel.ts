import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import type { Kit } from "../../blueprint/kitOf";
import { type BlueprintRead, parseBlueprint } from "../../blueprint/text/parseBlueprint";
import { unreadSaid } from "../../blueprint/text/unreadSaid";
import { type WorkbenchSaid, workbenchSaid } from "../said/workbenchSaid";
import { dismissible } from "./dismissible";

/** What was typed into the text and not applied, and the text it was typed over: what the bench keeps of it, said here in the panel's own words, as it needs nothing of the blueprint open. */
type Draft = { readonly typed: string; readonly over: string };

/** What the text shows: the blueprint's text, or what was typed into it before and not applied, said so; and where, at the line of the nodes chosen on the bench. */
export interface TextShown {
  readonly text: string;
  readonly draft: Draft | null;
  readonly kit: Kit;
  readonly chosen?: readonly string[];
}

/** Where a line of a text begins, counted from one: past every line before it, and the end of each. */
const startOf = (text: string, line: number) => text.split("\n").slice(0, line - 1).reduce((at, before) => at + before.length + 1, 0);

/** What the text asks of the bench: to write the blueprint as it says, and to keep what was typed into it, or nothing. */
export interface TextHands {
  applied(text: string): void;
  kept(draft: Draft | null): void;
}

/**
 * The blueprint as text, to read, to copy, or to write by hand: one node a
 * line, `name = kind input: value`, a value that names a node being a wire
 * from it. What cannot be read is said by its line as it is typed, and Apply
 * writes nothing while a line cannot be: it says which, the first, and leaves
 * the keyboard at its end, for a line the blueprint left out unseen would be
 * a line lost, and what was typed with it. Close, or Escape pressed anywhere in it,
 * or anywhere else where nothing else answers it, closes it applying nothing,
 * as every panel over a bench closes, though not a press elsewhere, which is a
 * look at what it says, or at what it would change (`dismissible`) — but what
 * was typed is kept, and shown again in its place the next time, said to be
 * not applied yet, for a panel put away by Escape is not words thrown away:
 * only Throw away does that, which shows the blueprint's text again. Closed,
 * whichever way, it gives the keyboard back to where it was, and says so.
 * Opened, and shown again by Throw away, the keyboard is at the start of the
 * line of the node chosen on the bench, the first in the text, or else at
 * the start of the text: where a browser leaves it, at the end of the last
 * line, a text that runs wider than its box opened in the middle of a line.
 */
export function openTextPanel(host: HTMLElement, shown: TextShown, hands: TextHands, closed: () => void = () => {}, phrases: WorkbenchSaid = workbenchSaid): () => void {
  const area = el("textarea", { class: "wb-text-area", spellcheck: false, "aria-label": "The blueprint as text", rows: 14 });
  area.value = shown.draft?.typed ?? shown.text;
  /** The text what is typed was typed over: as the blueprint was when the typing began. */
  let over = shown.draft?.over ?? shown.text;
  const note = el("p", { class: "wb-text-help wb-text-draft", "aria-live": "polite" }, shown.draft ? phrases.draft(shown.draft.over !== shown.text) : "");
  note.hidden = !shown.draft;
  const problems = el("ul", { class: "wb-problems", "aria-live": "polite" });
  const apply = el("button", { type: "button", class: "wb-apply" }, "Apply");
  const away = el("button", { type: "button", title: "Throw away what was typed, and show the blueprint's text again" }, "Throw away");
  const cancel = el("button", { type: "button" }, "Close");
  const copy = el("button", { type: "button" }, "Copy");
  const panel = el(
    "div",
    { class: "wb-text", role: "dialog", "aria-label": "The blueprint as text" },
    el("p", { class: "wb-text-help" }, phrases.text.before, el("code", {}, phrases.text.line), phrases.text.after),
    note,
    area,
    problems,
    el("div", { class: "wb-text-buttons" }, apply, copy, away, cancel),
  );
  const typed = () => area.value !== shown.text;
  /** What cannot be read, by line, under the text, where Apply is: first, where Apply was just refused, that it was, and for which line. */
  const check = (refused?: number) => {
    const read = parseBlueprint(area.value, shown.kit);
    // In the words the bench calls the parts of a blueprint by, as everything else it says.
    const said = read.problems.map((problem) => el("li", {}, `line ${problem.line}: ${unreadSaid(problem.unread, phrases.words)}`));
    problems.replaceChildren(...(refused === undefined ? [] : [el("li", {}, phrases.notApplied(refused))]), ...said);
    away.disabled = !typed();
    return read;
  };
  /** Where the text opens, read as it is now: at the start of the line of the node chosen on the bench, the first of them in the text, or else at its start. */
  const opening = ({ lines }: BlueprintRead) => {
    const line = Math.min(...(shown.chosen ?? []).flatMap((id) => lines.get(id) ?? []));
    return Number.isFinite(line) ? startOf(area.value, line) : 0;
  };
  /** The keyboard in the text, at a place, put there before it comes: a browser brings into view where the keyboard comes to, and not where it is put once it is there, so put after, it stayed where it came, at the end of the last line or wherever it had been. */
  const keyboardAt = (at: number) => {
    area.setSelectionRange(at, at);
    area.focus();
  };
  const back = keyboardBack(host.ownerDocument);
  let open = true;
  const close = (keep = true) => {
    if (!open) return;
    open = false;
    stop();
    back(panel);
    panel.remove();
    hands.kept(keep && typed() ? { typed: area.value, over } : null);
    closed();
  };
  const stop = dismissible(panel, () => close(), false);
  area.addEventListener("input", () => check());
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
    const unread = check().problems.map((problem) => problem.line);
    if (unread.length === 0) {
      close(false);
      return hands.applied(area.value);
    }
    // Refused, said where Apply is, and the keyboard left at the end of the first line that cannot be read.
    const line = Math.min(...unread);
    check(line);
    keyboardAt(area.value.split("\n").slice(0, line).join("\n").length);
  });
  away.addEventListener("click", () => {
    area.value = shown.text;
    over = shown.text;
    note.hidden = true;
    hands.kept(null);
    keyboardAt(opening(check()));
  });
  cancel.addEventListener("click", () => close());
  copy.addEventListener("click", () => {
    void navigator.clipboard?.writeText(area.value).then(() => {
      copy.textContent = "Copied";
    });
  });
  host.append(panel);
  keyboardAt(opening(check()));
  return () => close();
}
