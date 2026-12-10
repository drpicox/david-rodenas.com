import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import type { Kit } from "../../blueprint/kitOf";
import { parseBlueprint } from "../../blueprint/parseBlueprint";

/**
 * The blueprint as text, to read, to copy, or to write by hand: one node a
 * line, `name = kind input: value`, a value that names a node being a wire
 * from it. What cannot be read is said by its line as it is typed; applying
 * keeps every line that can be. Close, or Escape pressed anywhere in it,
 * closes it taking nothing, as every panel over a bench closes. Closed,
 * whichever way, it gives the keyboard back to where it was, and says so.
 */
export function openTextPanel(host: HTMLElement, text: string, kit: Kit, applied: (text: string) => void, closed: () => void = () => {}): () => void {
  const area = el("textarea", { class: "wb-text-area", spellcheck: false, "aria-label": "The blueprint as text", rows: 14 });
  area.value = text;
  const problems = el("ul", { class: "wb-problems", "aria-live": "polite" });
  const apply = el("button", { type: "button", class: "wb-apply" }, "Apply");
  const cancel = el("button", { type: "button" }, "Close");
  const copy = el("button", { type: "button" }, "Copy");
  const panel = el(
    "div",
    { class: "wb-text", role: "dialog", "aria-label": "The blueprint as text" },
    el("p", { class: "wb-text-help" }, "One node a line: ", el("code", {}, 'name = kind "Title" input: value'), ". A value that names another node, or name.output, is a wire from it; @ x y says where it stands."),
    area,
    problems,
    el("div", { class: "wb-text-buttons" }, apply, copy, cancel),
  );
  const check = () => {
    const read = parseBlueprint(area.value, kit);
    problems.replaceChildren(...read.problems.map((problem) => el("li", {}, `line ${problem.line}: ${problem.message}`)));
  };
  const back = keyboardBack(host.ownerDocument);
  let shown = true;
  const close = () => {
    if (!shown) return;
    shown = false;
    back(panel);
    panel.remove();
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
    close();
    applied(area.value);
  });
  cancel.addEventListener("click", close);
  copy.addEventListener("click", () => {
    void navigator.clipboard?.writeText(area.value).then(() => {
      copy.textContent = "Copied";
    });
  });
  host.append(panel);
  check();
  area.focus();
  return close;
}
