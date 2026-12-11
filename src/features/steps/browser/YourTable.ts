import { el } from "../../../platform/browser/el";
import { type InputShown, InputRow } from "../../../platform/workbench/browser/InputRow";

/** How many have been made, so that what each gave is named apart from every other on the page, for its box to be described by. */
let made = 0;

/** A table of the reader's own as it stands on the board: what it is called, the box it is pasted in, and what it gave. */
export interface TableShown {
  readonly name: string;
  readonly input: Pick<InputShown, "editor" | "value" | "options">;
  /** What it gave, or why it gave nothing, in words: its rows, as many as they are and called what they are, or the line that cannot be read. */
  readonly gave: string;
  /** Whether that is trouble to mend, rather than what it gave. */
  readonly trouble: boolean;
}

/**
 * A table of the reader's own, standing on the board where a dial would: in
 * Your own it is what a reader changes, as a dial is what they turn in the
 * page's other blueprints. Its name over the box it is pasted in, which the
 * frame's field for a pasted table is (`InputRow`): chosen whole when it is
 * reached, so that a paste takes its place, and cleared at a press; under
 * it, what it gave. Drawn as a dial of the board is, and like one, pointed
 * at, it marks the steps that read it.
 */
export class YourTable {
  readonly element: HTMLElement;
  private readonly name = el("span", { class: "wb-dial-name" });
  private readonly row = new InputRow(el("span", { class: "wb-dial-control" }));
  private readonly gave = el("p", { class: "wb-dial-about an-table-gave" });

  constructor(readonly node: string) {
    made += 1;
    this.gave.id = `an-table-gave-${made}`;
    this.element = el("div", { class: "wb-dial an-table", "data-node": node }, el("span", { class: "wb-dial-head" }, this.name), this.row.element, this.gave);
  }

  show({ name, input, gave, trouble }: TableShown): void {
    this.name.textContent = name;
    this.row.show({ ...input, options: { ...input.options, label: name } });
    // What it gave is heard with the box, by whoever cannot see it stand under it: its rows, or the line that cannot be read.
    this.row.element.querySelector("textarea")?.setAttribute("aria-describedby", this.gave.id);
    this.gave.textContent = gave;
    this.gave.classList.toggle("trouble", trouble);
  }
}
