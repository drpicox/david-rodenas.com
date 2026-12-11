import { el } from "../../../platform/browser/el";
import { openExamples } from "../../../platform/workbench/browser/openExamples";
import { openHelp } from "../../../platform/workbench/browser/openHelp";
import { openTextPanel } from "../../../platform/workbench/browser/openTextPanel";
import { keyCommandOf } from "../../../platform/workbench/keyCommandOf";
import type { OpenBlueprint } from "../../../platform/workbench/OpenBlueprint";
import { PanelSlot } from "../../../platform/workbench/PanelSlot";

type BenchSetting = ConstructorParameters<typeof OpenBlueprint>[0];
type Example = BenchSetting["examples"][number];
type Kit = BenchSetting["kit"];
/** The bench's phrasebook: the words Undo and Redo say what each would take back or do again in, as at every bench, and the text what cannot be read. */
type Phrases = NonNullable<Parameters<typeof openTextPanel>[4]>;

const PANELS = ["examples", "text", "help"] as const;
type PanelKind = (typeof PANELS)[number];

/** What the bar says that is its bench's own: the way to the canvas, and the help. */
export interface BarSaid {
  readonly instead: string;
  readonly insteadAbout: string;
  /** The title of the button that opens the help, which says what it is help with. */
  readonly helpAbout: string;
  readonly help: { readonly label: string; readonly lines: readonly (readonly [string, string])[]; readonly keys: readonly (readonly [string, string])[] };
}

/** What the bar asks of the bench it stands over. */
export interface BarHands {
  /** Another blueprint opened here, from the examples. */
  open(example: Example): void;
  /** One of the reader's own thrown away from the examples. */
  throwAway(example: Example): void;
  /** One of the reader's own renamed there: whatever says its name, saying it again. */
  renamed(): void;
  /** What the text, opened, marks as chosen: the step a reader was taken to. */
  chosen(): readonly string[];
}

/**
 * The bar over a bench of steps, as the canvas has one: another blueprint
 * of the page's or of the reader's own, Reset with whose the one open is,
 * Undo and Redo, each saying what it would take back or do again, the
 * blueprint as text, a link to it as it is, the help, and, where whoever
 * put the bench on the page offers it, the canvas in its place. A panel
 * opens right after it (`underBar`), one at a time, its button saying
 * whether it is open. The keys pressed on the bench are its own too: Undo
 * and Redo wherever the keyboard is, and Escape letting go of one thing.
 */
export class StepsBar {
  readonly element: HTMLElement;
  /** Where a panel opens, as at the canvas: right after the bar, where its last row ends however many rows it wraps to on a phone, so that none covers the button that puts it away; and read next after the bar. */
  readonly underBar = el("div", { class: "wb-under-bar" });
  /** Beside Reset, whose the blueprint open is: the page's own, or yours, which Reset takes back to the page's. */
  private readonly whose = el("span", { class: "wb-whose" });
  private readonly keys: Record<PanelKind | "undo" | "redo" | "reset", HTMLButtonElement>;
  private readonly panels = new PanelSlot();

  constructor(
    private readonly work: OpenBlueprint,
    private readonly kit: Kit,
    private readonly setting: BenchSetting,
    private readonly phrases: Phrases,
    private readonly said: BarSaid,
    private readonly hands: BarHands,
  ) {
    const key = (name: string, label: string, title: string, act: () => void) => {
      const made = el("button", { type: "button", class: `st-key-${name}`, title }, label);
      made.addEventListener("click", act);
      return made;
    };
    this.keys = {
      examples: key("examples", "Examples", "Open another blueprint here: one of the page's examples, or one of your own", () => this.toggleExamples()),
      undo: key("undo", "↶ Undo", phrases.bench.undo(""), () => work.undo()),
      redo: key("redo", "↷ Redo", phrases.bench.redo(""), () => work.redo()),
      reset: key("reset", "Reset", "Reset the blueprint to what the page wrote", () => work.reset()),
      text: key("text", "Text", "The blueprint as text, to read, copy or write", () => this.toggleText()),
      help: key("help", "Help", said.helpAbout, () => this.toggleHelp()),
    };
    for (const kind of PANELS) this.keys[kind].setAttribute("aria-expanded", "false");
    const link = key("link", "Link", "Copy a link to the blueprint as it is now", () => void this.share());
    // Offered only where the canvas can be put in its place: by whoever put the bench on the page, for a flag.
    const instead = setting.instead ? key("instead", said.instead, said.insteadAbout, () => this.setting.instead?.()) : null;
    this.element = el("div", { class: "wb-bar", role: "toolbar", "aria-label": "Blueprint" }, this.keys.examples, el("span", { class: "wb-reset" }, this.keys.reset, this.whose), this.keys.undo, this.keys.redo, this.keys.text, link, this.keys.help, instead);
  }

  /** What each key offers, as the blueprint open now stands: Undo and Redo saying what they would take back or do again, and whose it is beside Reset. */
  show(): void {
    const { work } = this;
    this.keys.undo.disabled = !work.canUndo;
    this.keys.redo.disabled = !work.canRedo;
    this.keys.reset.disabled = !work.canReset;
    this.keys.undo.title = this.phrases.bench.undo(work.undoing);
    this.keys.redo.title = this.phrases.bench.redo(work.redoing);
    // Offered while there is another blueprint to open: the page's, or one the reader began.
    this.keys.examples.hidden = work.examples.length < 2;
    const whose = work.whose;
    this.whose.dataset["whose"] = whose.is;
    this.whose.textContent = whose.said;
    this.whose.title = whose.about;
  }

  /** The panel open put away, the keyboard in it given to `home` first, where it would otherwise go nowhere: another blueprint takes the place of the one it was about. */
  letGo(home: HTMLElement): void {
    if (this.underBar.querySelector(".wb-examples, .wb-text, .wb-help")?.contains(document.activeElement)) home.focus({ preventScroll: true });
    this.panels.close();
  }

  /** The panel open put away, as Escape puts it away. Says whether there was one. */
  close(): boolean {
    return this.panels.close();
  }

  /**
   * The keys pressed on the bench: Escape lets go of one thing (`dismiss`),
   * in the order every bench keeps, and with nothing left is the page's.
   * Undo and Redo are the bench's wherever the keyboard is on it, a field
   * among it: what was typed there is one step, which Undo takes back whole.
   * A panel over it, and a form — a step's new name being written — keep
   * every key: what is written there is not the blueprint until it is applied.
   */
  listen(bench: HTMLElement, dismiss: () => boolean): void {
    bench.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (!event.defaultPrevented && !event.isComposing && dismiss()) event.preventDefault();
        return;
      }
      const within = (selector: string) => {
        const found = (event.target as Element).closest(selector);
        return found !== null && found !== bench;
      };
      const command = keyCommandOf(event, within("[role=dialog], form") ? "panel" : within("input, select, textarea, [contenteditable]") ? "field" : "canvas");
      if (command === "undo") this.work.undo();
      else if (command === "redo") this.work.redo();
      else return;
      event.preventDefault();
    });
  }

  /** A panel opened in place of any other, or, its button pressed again, put away: however it closes, its button says whether it is open. */
  private toggle(kind: PanelKind, show: (closed: () => void) => () => void): void {
    const button = this.keys[kind];
    // The button takes the keyboard first, for the panel to give it back there once it closes, as at the canvas: a press gave it
    // none in Safari or on a phone, and Escape in the text left it on the page's body, where the site's prompt takes a letter.
    if (this.panels.kind !== kind) button.focus({ preventScroll: true });
    this.panels.toggle(kind, show, (open) => button.setAttribute("aria-expanded", String(open)));
  }

  private toggleExamples(): void {
    const { work, hands } = this;
    this.toggle("examples", (closed) =>
      openExamples(this.underBar, work.examples, work.example, (example) => hands.open(example), closed, (example) => work.mine(example), {
        isYours: (example) => work.isYours(example),
        rename: (example, title) => {
          work.rename(example, title);
          hands.renamed();
        },
        throwAway: (example) => hands.throwAway(example),
      }),
    );
  }

  private toggleText(): void {
    this.toggle("text", (closed) =>
      openTextPanel(this.underBar, { text: this.work.text(), draft: this.work.draft, kit: this.kit, chosen: this.hands.chosen() }, { applied: (text) => void this.work.rewrite(text), kept: (draft) => this.work.keep(draft) }, closed, this.phrases),
    );
    if (this.panels.kind === "text") this.setting.told?.("text");
  }

  private toggleHelp(): void {
    this.toggle("help", (closed) => openHelp(this.underBar, this.said.help, closed));
  }

  private async share(): Promise<void> {
    const link = this.work.link();
    try {
      await this.setting.copy(link);
      this.work.tell("A link to this blueprint, as it is now, is copied: whoever opens it sees it so.");
    } catch {
      this.work.tell(link);
    }
  }
}
