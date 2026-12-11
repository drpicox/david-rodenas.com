import { noAnswerOf } from "../../../platform/blueprint/answers/noAnswerOf";
import { workedOutBy } from "../../../platform/blueprint/answers/workedOutBy";
import { withTitle } from "../../../platform/blueprint/edits/withTitle";
import { el } from "../../../platform/browser/el";
import { keyboardKept } from "../../../platform/browser/keyboardKept";
import { AnswersStrip } from "../../../platform/workbench/browser/AnswersStrip";
import { BoardView } from "../../../platform/workbench/browser/BoardView";
import { OpenBlueprint } from "../../../platform/workbench/OpenBlueprint";
import { plainKitOf } from "../../../platform/workbench/plainKitOf";
import { type WorkbenchSaid, workbenchSaid } from "../../../platform/workbench/said/workbenchSaid";
import { chainOf } from "../chainOf";
import { type Step, stepsOf } from "../stepsOf";
import { MapView } from "./MapView";
import { StepCards } from "./StepCards";
import { type BarSaid, StepsBar } from "./StepsBar";

/*
 * What the list is handed and works with, named through the blueprint open
 * rather than from the files that say them: the list stands on the same few
 * pieces as every bench, and the core of the source stays as deep.
 */
type BenchSetting = ConstructorParameters<typeof OpenBlueprint>[0];
type Example = BenchSetting["examples"][number];
type Kit = BenchSetting["kit"];
type Card = ReturnType<OpenBlueprint["cards"]>[number];

/** What the list says of itself, in the words a reader is told for the parts of a blueprint: the canvas's, or plainer ones a flag asks for. */
function ownSaid({ node, wire, dial, canvas, board }: WorkbenchSaid["words"]) {
  const drawn = `${node.many} and ${wire.many}`;
  return {
    label: "The steps the blueprint is made of, in the order its data flows",
    head: (count: number) => `How it is made, in ${count === 1 ? "one step" : `${count} steps`}`,
    map: `As ${drawn}`,
    drawing: (nodes: number, wires: number) => `The blueprint as it now is: ${nodes} ${nodes === 1 ? node.one : node.many} and ${wires} ${wires === 1 ? wire.one : wire.many}`,
    all: "Show all",
    chain: (title: string, count: number, every: boolean) => (every ? `${title} stands on every step.` : `${title} stands on the ${count === 1 ? "step" : `${count} steps`} lit; the rest stand back.`),
    traced: (title: string, number: number, drawnBy: boolean) => `${title} is ${drawnBy ? "drawn" : "worked out"} in step ${number}, lit with the steps it stands on.`,
    found: (number: number) => `Step ${number} holds it back: what it says under it is why.`,
    bar: (instead: boolean): BarSaid => ({
      instead: `Work on it as ${drawn}`,
      insteadAbout: `Work on it as ${drawn}: ${canvas.the} in this place, on the blueprint as it now is`,
      helpAbout: "Help: how the steps are read and changed",
      help: {
        label: "How the steps are read and changed",
        lines: [
          ["Each step", `is a sentence, in the order the data flows. A word in a box is what the step is told: change it there, and every answer after it is worked out again. Under the step is what it gave, and where it is shown ${board.on}.`],
          [`A word that is also ${dial.a} ${board.on}`, "is one value in two places: change either, and both change."],
          ["How is this worked out?", `under a picture ${board.on} lights the steps it stands on, the rest standing back, and takes you to the step that works it out. Show all, or Escape, brings every step back.`],
          [`Under the ${dial.many}`, "is what the last change did: what was done, then each figure it changed, as it is now and as it was. ↶ Undo there takes it back."],
          ["Undo, or Ctrl+Z,", "takes back the last change, and Redo, or Ctrl+Shift+Z, does it again. Reset goes back to the blueprint as the page wrote it; beside it is whose the one open is."],
          ["+ Add a step here", "under a step opens what can come after it, in two groups: what changes the rows on their way, which the steps after it then use, and what only looks at them. Where a step asks for a value, each value says what it would keep, and the one under the pointer what the answers would become. Or say in words what you want."],
          ["Applies to", "under a step you put in names the steps that use what it gives: ✕ takes one off it, and that one reads what it read before."],
          ["A step drawn dashed", `changes no answer: what it gives goes to no picture ${board.on}, so nothing done to it changes one until a step after it puts what it gives there.`],
          ["⋯", "beside a step renames it, takes it out, the steps after it reading what it was handed, or shows the rows it gave."],
          [`As ${drawn}`, "under the steps, draws the blueprint as it now is, to look at."],
          ...(instead ? [[`Work on it as ${drawn}`, `puts ${canvas.the} in this place, on the blueprint as it now is, where steps are added and taken out by hand. The steps are a flag away: flags steps on.`] as const] : []),
          ["Examples", "opens another of the page's blueprints here, or one of your own. Your changes to each are kept apart, in this browser."],
          ["Text", "is the blueprint as it is written, to read, copy or write by hand: Apply writes it."],
          ["Link", "copies a link to the blueprint as it now is: whoever opens it sees it so."],
        ],
        keys: [
          ["Ctrl+Z", "takes back the last change, in a box too; Ctrl+Shift+Z, or Ctrl+Y, does it again. On a Mac, ⌘ does what Ctrl does."],
          ["Escape", "closes what is open under a step or over the steps, then brings every step back."],
        ],
      },
    }),
  };
}

/**
 * A blueprint read as numbered steps, beside its board: each step a
 * sentence, in the order its data flows, whose words in a box are what the
 * step is told, changed there; under each, what it gave, and where the board
 * shows it. A trial of the going-over David asked for, to make the
 * blueprints trivial for anyone: the same blueprint open, the same board,
 * the same report under its dials and the same Undo as at the canvas,
 * another idea of how a blueprint is read. A dial and the word a step reads
 * it in are one value in two places, turned in either. How is this worked
 * out? under a picture lights the steps it stands on, and takes the reader
 * to the one that works it out. The blueprint as boxes and wires is folded
 * under the steps, to look at, and the canvas is a press away, on the
 * blueprint as it now is. No whole window: a list needs no room it has not.
 * What a step is called, and the board, are said in the words the reader
 * asked for; the steps themselves in each kind's own sentence.
 */
export class StepsBench {
  readonly element: HTMLElement;
  private readonly kit: Kit;
  private readonly phrases: WorkbenchSaid;
  private readonly said: ReturnType<typeof ownSaid>;
  /** The blueprint open here: its history, its runs, the reader's own version of it. The list only draws it, and hands it what hands do. */
  private readonly work: OpenBlueprint;
  private readonly board: BoardView;
  private readonly strip: AnswersStrip;
  private readonly map: MapView;
  private readonly bar: StepsBar;
  /** Each step drawn, and what is open under it. */
  private readonly cards: StepCards;
  /** The steps as last drawn. */
  private steps: readonly Step[] = [];
  private readonly list = el("ol", { class: "st-list" });
  private readonly head = el("p", { class: "st-head" });
  private readonly chainSaid = el("span", {});
  private readonly chain: HTMLElement;
  /** The steps, and the keyboard's place on the bench when what it was on is gone. */
  private readonly column: HTMLElement;
  private readonly about = el("p", { class: "bp-about st-about" });
  private readonly status = el("p", { class: "st-status", "aria-live": "polite" });
  /** The picture asked how it is worked out, the step that works it out, and what was said of it: its steps lit until Show all, Escape, or another blueprint. */
  private traced: { readonly picture: string; readonly by: string; readonly said: string } | null = null;
  /** What is pointed at on the board, whose steps are marked while it is. */
  private pointed: string | null = null;

  constructor(private readonly setting: BenchSetting) {
    this.phrases = workbenchSaid.in(setting.words);
    this.said = ownSaid(this.phrases.words);
    // The kinds called by their plain titles where the words asked for say so, as the canvas calls them.
    this.kit = setting.words?.plainTitles ? plainKitOf(setting.kit) : setting.kit;
    // Kept without where the nodes stand: a list places none, and the canvas, asked for instead, tidies what does not say. Each step called as the list calls it, at Undo too: the trend by the figure it works out.
    this.work = new OpenBlueprint({ ...setting, kit: this.kit }, () => this.render(), { positions: false, called: StepCards.calledIn(this.kit) }, setting.words);
    this.board = new BoardView(
      {
        turn: (node, value, done) => this.work.write(node, "value", value, done),
        // How a picture is worked out, or what holds it back, asked of the board: counted, as every bench counts it.
        find: (node) => {
          this.setting.told?.("traced");
          this.find(node);
        },
        trace: (picture) => {
          this.setting.told?.("traced");
          this.trace(picture);
        },
        point: (node) => this.point(node),
        pointHow: (picture) => this.point(workedOutBy(this.work.now, this.kit, picture) ?? picture),
        rename: (node, title) => this.work.edit(withTitle(this.work.now, node, title)),
        undo: () => this.work.undo(),
        redo: () => this.work.redo(),
      },
      this.phrases,
    );
    this.strip = new AnswersStrip(this.board.element, this.phrases);
    this.map = new MapView(this.said.map);
    this.cards = new StepCards(this.work, this.kit, setting, this.phrases, {
      numberOf: (node) => this.steps.findIndex((step) => step.node === node) + 1,
      bring: (node) => this.land(node),
      render: () => this.render(),
      home: () => this.column,
    });
    this.bar = new StepsBar(this.work, this.kit, setting, this.phrases, this.said.bar(setting.instead !== undefined), {
      open: (example) => this.open(example),
      throwAway: (example) => this.throwAway(example),
      renamed: () => this.tellAbout(),
      chosen: () => (this.cards.landed === null ? [] : [this.cards.landed.node]),
    });

    const showAll = el("button", { type: "button", class: "st-all" }, this.said.all);
    showAll.addEventListener("click", () => this.untrace());
    this.chain = el("p", { class: "st-chain", hidden: true }, this.chainSaid, " ", showAll);
    this.column = el("section", { class: "st-steps", tabindex: -1, "aria-label": this.said.label }, this.strip.element, this.head, this.chain, this.list);
    // Marked a bench, so the site's prompt, which takes a letter typed anywhere, leaves the keys pressed here to it.
    this.element = el(
      "div",
      { class: "st-bench", "data-bench": "steps" },
      this.bar.element,
      this.bar.underBar,
      this.about,
      this.status,
      // The board first, as a phone shows it, over the steps: a keyboard and a voice meet the answers, then how they are worked out, in the order the eye does wherever they stand one over the other; side by side, both are in view at once.
      el("div", { class: "st-main" }, el("section", { class: "st-answers" }, this.board.element), this.column),
      // Under both columns, as wide as the bench: what it draws is the answers as much as the steps, and its words are read nearer the size the still draws them.
      this.map.element,
    );
    this.bar.listen(this.element, () => this.dismiss());
    if (this.work.still) this.board.showStill(this.work.still);
    this.tellAbout();
    this.render();
  }

  /** The list lays itself out: there is nothing to measure once it is on the page. */
  placed(): void {}

  wake(): void {
    this.work.wake();
  }

  /** One of the page's examples, open here: as the reader left it, if they did, and Reset going back to it. */
  open(example: Example): void {
    if (example === this.work.example) return;
    this.forgetHand();
    this.work.open(example);
    this.tellAbout();
  }

  /** A blueprint written by someone else — an agent — shown as an edit, so that Undo and Reset still work. */
  ask(text: string): void {
    this.forgetHand();
    this.work.ask(text);
  }

  stop(): void {
    this.work.stop();
    this.strip.stop();
    this.forgetHand();
  }

  // ---- drawing

  private tellAbout(): void {
    const { title, about } = this.work.example;
    this.about.replaceChildren(el("strong", {}, title), about ? ` ${about}` : "");
    this.about.hidden = !title;
  }

  private render(): void {
    // What is drawn again may take away or switch off what the keyboard is on: a step gone, Undo once there is nothing to undo.
    const keyboard = this.element.contains(document.activeElement);
    const { work } = this;
    // A picture taken away, by Undo or by an agent's blueprint, is asked no longer.
    if (this.traced && !work.now.nodes.some((node) => node.id === this.traced?.picture)) this.forgetTrace();
    const cards = work.cards();
    // The board the build wrote stays until the blueprint has run here, so that the pictures do not blink out while it does.
    if (work.ran || !work.still) {
      this.board.show(work.dials(), cards, this.traced?.picture ?? null, work.report);
      this.strip.show(cards, work.report?.was);
    }
    this.drawSteps(cards);
    this.bar.show();
    this.status.textContent = work.notice;
    this.map.show(work.now, this.kit, work.evaluation, this.setting.files.read, this.said.drawing(work.now.nodes.length, work.now.wires.length));
    if (keyboard) keyboardKept(this.element, this.column);
  }

  /** The steps, drawn again in place, in the order the data flows; those the picture asked about lit, the rest standing back. */
  private drawSteps(cards: readonly Card[]): void {
    const { work, kit } = this;
    this.steps = stepsOf(work.now, kit);
    const lit = this.traced ? new Set(chainOf(work.now, kit, this.traced.picture).flatMap((link) => ("folded" in link ? link.folded : [link]).map((step) => step.node))) : null;
    this.head.textContent = this.said.head(this.steps.length);
    // A step a reader put in beside the rest, or after one such, changes no answer: said so, as every place that draws a step marks it.
    const drawn = this.cards.draw(this.steps, cards, noAnswerOf(work.now, kit));
    drawn.forEach((element, at) => element.classList.toggle("st-dim", lit !== null && !lit.has(this.steps[at]?.node ?? "")));
    // Moved only where the order changed: a step moved would lose the keyboard a hand has in it.
    if (drawn.length !== this.list.children.length || drawn.some((element, at) => this.list.children[at] !== element)) this.list.replaceChildren(...drawn);
    this.chain.hidden = lit === null;
    if (this.traced && lit) {
      const count = this.steps.filter((step) => lit.has(step.node)).length;
      this.chainSaid.textContent = this.said.chain(this.titleOf(this.traced.picture), count, count === this.steps.length);
    }
    this.markPointed();
  }

  /** A picture by the title it is drawn under: its own, or its kind's. */
  private titleOf(id: string): string {
    const node = this.work.now.nodes.find((each) => each.id === id);
    return node?.title ?? this.kit.kinds.get(node?.kind ?? "")?.title ?? id;
  }

  /** The step a node is read in: its own, or, for a number that only shows a figure, the step that works it out; none for a dial, which the board turns. */
  private stepOf(id: string): Step | undefined {
    return this.steps.find((step) => step.node === id || step.shown.some((one) => one.node === id));
  }

  // ---- what the board asks of the list

  /**
   * How a picture of the board is worked out, asked under it: the steps it
   * stands on lit (`chainOf`), the rest standing back, and the reader taken
   * to the step that works it out — the trend, for the change each decade —
   * which the keyboard is put on; said, until every step is shown again.
   */
  private trace(picture: string): void {
    const by = this.stepOf(workedOutBy(this.work.now, this.kit, picture) ?? picture);
    if (!by) return;
    const said = this.said.traced(this.titleOf(picture), this.steps.indexOf(by) + 1, by.node === picture);
    if (this.traced) this.work.stopSaying(this.traced.said);
    this.traced = { picture, by: by.node, said };
    this.cards.land(by.node, said);
  }

  /** The step that holds a picture back, found from the board: the reader taken to it, and told that what it says is why. */
  private find(node: string): void {
    const step = this.stepOf(node);
    if (!step) return;
    this.cards.land(step.node, this.said.found(this.steps.indexOf(step) + 1));
  }

  /** A step brought into view, the page moved no more than it has to, and the keyboard put on it, as on whatever a reader is taken to. */
  private land(node: string): void {
    const step = this.cards.element(node);
    step?.scrollIntoView?.({ block: "nearest" });
    step?.focus({ preventScroll: true });
  }

  /** Every step shown again. */
  private untrace(): void {
    if (!this.traced) return;
    const back = this.element.contains(document.activeElement);
    this.forgetTrace();
    this.render();
    if (back) this.column.focus({ preventScroll: true });
  }

  private forgetTrace(): void {
    if (this.traced) this.work.stopSaying(this.traced.said);
    this.traced = null;
    this.cards.unland();
  }

  /** What a hand points at on the board — a dial, a picture — marked on the steps it comes from while it does. */
  private point(node: string | null): void {
    if (node === this.pointed) return;
    this.pointed = node;
    this.markPointed();
  }

  private markPointed(): void {
    const { pointed } = this;
    const dial = pointed === null ? undefined : this.work.dials().find((each) => each.node === pointed);
    this.cards.mark(new Set((dial ? dial.targets.map((target) => target.node) : pointed === null ? [] : [pointed]).flatMap((id) => this.stepOf(id)?.node ?? [])));
  }

  // ---- letting go

  /**
   * Whatever a hand held in the blueprint open, let go of before another
   * takes its place: a panel open over the list, the keyboard in it given to
   * the steps, what is open under a step, and the steps an answer stands on, lit.
   */
  private forgetHand(): void {
    this.bar.letGo(this.column);
    this.cards.forget();
    this.forgetTrace();
    this.pointed = null;
  }

  /** The last thing opened let go of: what is open under a step, a panel, then the steps an answer stands on, lit. Says whether there was one: with none, Escape is the page's. */
  private dismiss(): boolean {
    if (this.cards.closeOpen()) return true;
    if (this.bar.close()) return true;
    if (this.traced) {
      this.untrace();
      return true;
    }
    if (!this.cards.unland()) return false;
    this.render();
    return true;
  }

  /** A blueprint of the reader's own thrown away: the one open, left for the page's first, which opens in its place. */
  private throwAway(example: Example): void {
    if (example === this.work.example) this.forgetHand();
    this.work.throwAway(example);
    this.tellAbout();
  }
}
