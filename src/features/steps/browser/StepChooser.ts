import { el } from "../../../platform/browser/el";
import { keyboardBack } from "../../../platform/browser/keyboardBack";

/** An offer as the chooser shows it: what it is called. What it is besides is for whoever opened the chooser to put in. */
interface Offered {
  readonly label: string;
}

/** The values an offer asks a reader to choose from: for which input, the step's sentence as far as it, and each value with what the step would give for it. */
interface Values {
  readonly pin: string;
  readonly asks: string;
  readonly choices: readonly { readonly value: string; readonly label: string; readonly gives?: string }[];
}

/**
 * What the chooser is handed, to draw and to do: what can come after one
 * step, what each would do before it is put in, and putting one in, which
 * is whoever opened it's to do and say.
 */
export interface ChooserHands<Offer extends Offered> {
  /** Where it opens, said over it: After step 4, A year a row — 19 years, 2007 to 2025. */
  readonly at: string;
  /** The steps that read what the step gives, which a step that changes the rows hands them on to: asked about where there are two or more. */
  readonly readers: readonly { readonly node: string; readonly name: string }[];
  /** What can come after it, in two groups, for the words typed, or for none. */
  offers(words: string): { readonly change: readonly Offer[]; readonly look: readonly Offer[] };
  /** The values an offer asks for, for the readers chosen; none, where it asks for none from a list, and is put in at once. */
  values(offer: Offer, readers: readonly string[]): Values | null;
  /** What the board's answers would become with the offer put in so, said as the board would say them. */
  answer(offer: Offer, readers: readonly string[], written: Readonly<Record<string, string>>): string;
  /** The offer put in, handed on to the readers chosen, with what was chosen for it written: one edit. */
  put(offer: Offer, readers: readonly string[], written?: Readonly<Record<string, string>>): void;
  /** Words typed that find nothing to offer: told once, until words find something again. */
  foundNothing(): void;
  /** Closed by its own button: whoever opened it lets it go. */
  closed(): void;
}

/** What the chooser says, in the words a reader is told. */
export interface ChooserSaid {
  readonly label: string;
  readonly close: string;
  readonly change: readonly [string, string];
  readonly look: readonly [string, string];
  readonly uses: string;
  readonly words: string;
  readonly hint: string;
  readonly none: string;
  readonly nothing: string;
  readonly back: string;
  /** What the answers would become with a value, said over the values: 2015 → Each decade: +1.01 °C a decade, was +1.12. */
  readonly would: (value: string, answers: string) => string;
}

/** What one answer may take to be worked out as a hand moves over a choice: past this, the choices say what they keep and no more, rather than keep a hand waiting. */
const BUDGET = 40;

/**
 * What a reader can put in after a step of a list, opened in place under it
 * — never floating over the steps it is about — in two groups that say what
 * a choice does before it is made: what changes the rows on their way, which
 * what comes after uses, and what only looks at them, after which nothing
 * changes; and under them a field to say in words what is wanted. Where two
 * or more steps read what the step gives, it asks first which of them a
 * step that changes the rows is to hand them on to, each ticked. An offer
 * that asks for a value of its column — the years a filter keeps from — lists
 * the values, each saying what the step would give for it, and, over them,
 * what the answers would become with the one under the pointer, the finger
 * or the keyboard, worked out within a time budget; another is put in at
 * once. Choosing is one edit, whoever opened it's to make. Words that find
 * nothing are told once. On a finger, the keyboard is not offered to the
 * words, which would cover the list on a phone.
 */
export class StepChooser<Offer extends Offered> {
  readonly element: HTMLElement;
  private readonly offered = el("div", { class: "st-chooser-offers" });
  private readonly groups = el("div", { class: "st-chooser-groups" });
  private readonly search: HTMLInputElement;
  private readonly none: HTMLElement;
  private readonly valued = el("div", { class: "st-chooser-values", hidden: true });
  /** What the answers would become with the value under a hand: one line over the values, its room kept, so that nothing moves under the hand as it fills. */
  private readonly answer = el("p", { class: "st-chooser-answer", "aria-live": "polite" });
  private readonly ticked: Set<string>;
  private readonly back: (closing: Element) => void;
  private words = "";
  /** Whether words typed found nothing, as was told: told again only once they find something. */
  private foundNone = false;
  /** Whether an answer took longer than the budget to work out: no more are, while it is open. */
  private slow = false;
  /** The offer whose values are listed, and the answers already worked out for its values, for the readers ticked. */
  private choosing: { readonly offer: Offer; readonly values: Values; readonly answers: Map<string, string> } | null = null;

  constructor(
    host: HTMLElement,
    private hands: ChooserHands<Offer>,
    private readonly said: ChooserSaid,
    private readonly now: () => number = () => performance.now(),
  ) {
    const page = host.ownerDocument;
    this.back = keyboardBack(page);
    this.ticked = new Set(hands.readers.map((reader) => reader.node));
    const close = el("button", { type: "button", class: "st-chooser-close", title: said.close, "aria-label": said.close }, "✕");
    close.addEventListener("click", () => this.hands.closed());
    this.search = el("input", { type: "search", placeholder: said.hint, "aria-label": `${said.words} ${said.hint}`, autocomplete: "off", spellcheck: "false" });
    this.search.addEventListener("input", () => {
      this.words = this.search.value;
      this.drawOffers();
      // The list over the words grows and shrinks as they are typed: what they find is kept in view with them, as far as the window has room.
      this.element.scrollIntoView?.({ block: "nearest" });
    });
    this.none = el("p", { class: "st-chooser-none", hidden: true }, said.none);
    this.offered.append(this.groups, el("label", { class: "st-chooser-words" }, el("span", {}, said.words), " ", this.search), this.none);
    this.element = el(
      "div",
      { class: "st-chooser wb-menu", role: "dialog", "aria-label": said.label, tabindex: -1 },
      el("div", { class: "st-chooser-head" }, el("p", { class: "st-chooser-at" }, hands.at), close),
      this.offered,
      this.valued,
    );
    this.element.addEventListener("keydown", (event) => this.key(event));
    this.element.addEventListener("pointerover", (event) => this.preview(event.target));
    this.element.addEventListener("focusin", (event) => this.preview(event.target));
    host.append(this.element);
    this.drawOffers();
    this.keyboardTo(this.search);
    this.element.scrollIntoView?.({ block: "nearest" });
  }

  /** What it offers worked out again, on a newer run of the same blueprint: the words typed and the steps ticked kept, the values listed left as they are, and what the one under a hand would give worked out again. */
  refresh(hands: ChooserHands<Offer>): void {
    const readers = new Set(this.hands.readers.map((reader) => reader.node));
    for (const reader of hands.readers) if (!readers.has(reader.node)) this.ticked.add(reader.node);
    this.hands = hands;
    if (!this.choosing) {
      this.drawOffers();
      return;
    }
    // What a value would do was worked out on the run before, a file perhaps still on its way.
    this.choosing.answers.clear();
    this.preview(this.valued.querySelector(".st-previewed"));
  }

  /** Taken away, the keyboard given back to what opened it, if it was in it. */
  close(): void {
    this.back(this.element);
    this.element.remove();
  }

  private get chosen(): readonly string[] {
    return this.hands.readers.map((reader) => reader.node).filter((node) => this.ticked.has(node));
  }

  /** The two groups, for the words typed, or for none: each offer one button, and, in the first, which steps it would hand the rows on to. */
  private drawOffers(): void {
    const { change, look } = this.hands.offers(this.words);
    const typed = this.words.trim() !== "";
    const found = change.length + look.length > 0;
    if (typed && !found && !this.foundNone) this.hands.foundNothing();
    this.foundNone = typed && !found;
    this.none.hidden = !this.foundNone;
    const group = ([head, why]: readonly [string, string], offers: readonly Offer[], uses: boolean) =>
      offers.length === 0
        ? null
        : el(
            "section",
            // A group named, not a heading: the page's headings are its own, and a list of what to add is no part of what the page is about.
            { class: "st-chooser-group", role: "group", "aria-label": `${head} — ${why}` },
            el("p", { class: "st-chooser-title" }, el("strong", {}, head), el("span", { class: "st-chooser-why" }, ` — ${why}`)),
            uses ? this.uses() : null,
            el("ul", {}, ...offers.map((offer) => el("li", {}, this.button("st-offer", [offer.label], () => this.choose(offer))))),
          );
    this.groups.replaceChildren(...[group(this.said.change, change, true), group(this.said.look, look, false), !typed && !found ? el("p", { class: "st-chooser-none" }, this.said.nothing) : null].filter((part) => part !== null));
  }

  /** Which of the steps that read what the step gives a step that changes the rows is to hand them on to, each ticked to begin with: asked only where there are two or more. */
  private uses(): HTMLElement | null {
    if (this.hands.readers.length < 2) return null;
    return el(
      "fieldset",
      { class: "st-chooser-uses" },
      el("legend", {}, this.said.uses),
      ...this.hands.readers.map((reader) => {
        const box = el("input", { type: "checkbox", value: reader.node, checked: this.ticked.has(reader.node) });
        box.addEventListener("change", () => {
          if (box.checked) this.ticked.add(reader.node);
          else this.ticked.delete(reader.node);
          // What a value would do depends on which steps use it: worked out again as each comes under a hand.
          if (this.choosing) this.choosing.answers.clear();
          this.answer.textContent = "";
        });
        return el("label", { class: "st-chooser-use" }, box, " ", reader.name);
      }),
    );
  }

  private button(kind: string, words: readonly (string | HTMLElement)[], act: () => void): HTMLButtonElement {
    const made = el("button", { type: "button", class: kind }, ...words);
    made.addEventListener("click", act);
    return made;
  }

  /** An offer chosen: put in at once, or, where it asks for a value of its column, the values listed first. */
  private choose(offer: Offer): void {
    const values = this.hands.values(offer, this.chosen);
    if (!values) {
      this.hands.put(offer, this.chosen);
      return;
    }
    this.choosing = { offer, values, answers: new Map() };
    const back = this.button("st-chooser-back", [this.said.back], () => this.unchoose());
    const choices = values.choices.map((choice) => {
      const made = this.button("st-value", [el("span", { class: "st-value-label" }, choice.label), choice.gives ? el("span", { class: "st-gives" }, choice.gives) : ""], () => this.hands.put(offer, this.chosen, { [values.pin]: choice.value }));
      made.dataset["value"] = choice.value;
      return el("li", {}, made);
    });
    this.answer.textContent = "";
    this.valued.replaceChildren(back, el("p", { class: "st-chooser-asks" }, `${values.asks} …`), this.uses() ?? "", this.answer, el("ul", {}, ...choices));
    this.offered.hidden = true;
    this.valued.hidden = false;
    this.keyboardTo(this.valued.querySelector<HTMLElement>(".st-value"));
  }

  /** Back to every offer, the words typed as they were. */
  private unchoose(): void {
    this.choosing = null;
    this.valued.hidden = true;
    this.valued.replaceChildren();
    this.offered.hidden = false;
    this.drawOffers();
    this.keyboardTo(this.search);
  }

  /**
   * The keyboard put where a hand goes next, the page left where it stands:
   * on what it is handed, or, under a finger, on the chooser itself, so that
   * no field it lands in raises a phone's keyboard over what is listed.
   */
  private keyboardTo(next: HTMLElement | null): void {
    const fingers = this.element.ownerDocument.defaultView?.matchMedia?.("(pointer: coarse)").matches ?? false;
    (fingers ? this.element : next)?.focus({ preventScroll: true });
  }

  /** What the answers would become with the value under a hand, said over the values, the value marked; within a time budget, past which no more are worked out. */
  private preview(target: EventTarget | null): void {
    const choosing = this.choosing;
    const button = target instanceof Element ? target.closest<HTMLElement>(".st-value") : null;
    const value = button?.dataset["value"];
    if (!choosing || !button || value === undefined) return;
    for (const each of this.valued.querySelectorAll(".st-value")) each.classList.toggle("st-previewed", each === button);
    let said = choosing.answers.get(value);
    if (said === undefined && !this.slow) {
      const start = this.now();
      said = this.hands.answer(choosing.offer, this.chosen, { [choosing.values.pin]: value });
      if (this.now() - start > BUDGET) this.slow = true;
      choosing.answers.set(value, said);
    }
    const label = choosing.values.choices.find((choice) => choice.value === value)?.label ?? value;
    this.answer.textContent = said ? this.said.would(label, said) : "";
  }

  /** The arrows move along what can be pressed, and Enter in the words puts in the first thing they found. */
  private key(event: KeyboardEvent): void {
    if (event.key === "Enter" && event.target === this.search) {
      const { change, look } = this.hands.offers(this.words);
      const first = change[0] ?? look[0];
      if (first) this.choose(first);
      event.preventDefault();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const stops = [...this.element.querySelectorAll<HTMLElement>("button.st-offer, button.st-value, input[type=search]")].filter((stop) => stop.closest("[hidden]") === null);
    const at = stops.indexOf(event.target as HTMLElement);
    const next = stops[at < 0 ? 0 : (at + (event.key === "ArrowDown" ? 1 : -1) + stops.length) % stops.length];
    next?.focus();
    event.preventDefault();
  }
}
