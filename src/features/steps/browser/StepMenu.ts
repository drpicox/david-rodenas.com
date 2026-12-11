import { el } from "../../../platform/browser/el";
import { keyboardBack } from "../../../platform/browser/keyboardBack";

/** What a step's menu does, which whoever opened it does and says: each one edit, but seeing its rows, which changes nothing. */
export interface MenuHands {
  rename(title: string): void;
  takeOut(): void;
  rows(): void;
  closed(): void;
}

/** What a step's menu says, in the words a reader is told. */
export interface MenuSaid {
  readonly label: string;
  readonly rename: string;
  readonly name: string;
  readonly renamed: string;
  readonly cancel: string;
  readonly close: string;
  readonly takeOut: readonly [string, string];
  /** Seeing its rows, or putting them away, as they are not or are shown; nothing, for a step that gives no rows. */
  readonly rows?: string;
}

/**
 * What else can be done with a step of a list, opened in place under its
 * sentence: give it another name, which the list then calls it by wherever
 * it names it — the steps that read it, what opens after it, what a step
 * applies to, its menu; take it out, the steps after it reading what it was
 * handed; or see the rows it gave. Renaming writes the name in a field where
 * the menu stood, holding the name it is called by, Enter keeping it.
 */
export class StepMenu {
  readonly element: HTMLElement;
  private readonly back: (closing: Element) => void;
  private readonly actions: HTMLElement;

  constructor(
    host: HTMLElement,
    private readonly title: string,
    private readonly hands: MenuHands,
    private readonly said: MenuSaid,
  ) {
    this.back = keyboardBack(host.ownerDocument);
    const button = (kind: string, words: string, act: () => void, about?: string) => {
      const made = el("button", { type: "button", class: kind, title: about }, words);
      made.addEventListener("click", act);
      return made;
    };
    this.actions = el(
      "div",
      { class: "st-menu-actions" },
      button("st-menu-rename", said.rename, () => this.renaming()),
      button("st-menu-out", said.takeOut[0], () => hands.takeOut(), said.takeOut[1]),
      said.rows ? button("st-menu-rows", said.rows, () => hands.rows()) : null,
      button("st-menu-close", "✕", () => hands.closed(), said.close),
    );
    this.actions.querySelector(".st-menu-close")?.setAttribute("aria-label", said.close);
    this.element = el("div", { class: "st-menu", role: "group", "aria-label": said.label }, this.actions);
    host.append(this.element);
    this.actions.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
  }

  /** Taken away, the keyboard given back to what opened it, if it was in it. */
  close(): void {
    this.back(this.element);
    this.element.remove();
  }

  /** A field in the menu's place, holding the name it has, to write another: Enter keeps it, Cancel goes back to the menu. */
  private renaming(): void {
    const field = el("input", { type: "text", value: this.title, autocomplete: "off" });
    const cancel = el("button", { type: "button", class: "st-menu-cancel" }, this.said.cancel);
    const form = el("form", { class: "st-menu-name" }, el("label", {}, el("span", {}, this.said.name), " ", field), " ", el("button", { type: "submit" }, this.said.renamed), " ", cancel);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.hands.rename(field.value);
    });
    cancel.addEventListener("click", () => {
      form.remove();
      this.actions.hidden = false;
      this.actions.querySelector<HTMLElement>(".st-menu-rename")?.focus({ preventScroll: true });
    });
    this.actions.hidden = true;
    this.element.append(form);
    field.focus({ preventScroll: true });
    field.select();
  }
}
