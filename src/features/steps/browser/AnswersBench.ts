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
import { looseEndsOf } from "../looseEndsOf";
import { type HowLink, HowPanel } from "./HowPanel";
import { StepCards } from "./StepCards";
import { type BarSaid, StepsBar } from "./StepsBar";
import { YourTable } from "./YourTable";

/*
 * What the bench is handed and works with, named through the blueprint open
 * rather than from the files that say them: it stands on the same few
 * pieces as every bench, and the core of the source stays as deep.
 */
type BenchSetting = ConstructorParameters<typeof OpenBlueprint>[0];
type Example = BenchSetting["examples"][number];
type Kit = BenchSetting["kit"];
type Card = ReturnType<OpenBlueprint["cards"]>[number];
/** Where a node stands after a run, or nothing, before its first. */
type Result = ReturnType<OpenBlueprint["evaluation"]["get"]>;
type Link = ReturnType<typeof chainOf>[number];
type Step = Exclude<Link, { readonly folded: unknown }>;

/** Some words, written as a sentence starts. */
const first = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

/**
 * Whether a step the reader is taken to has said what it gave, or why it gave
 * nothing: not before its first run, nor while what it is worked out from
 * waits for a file. None is a source, which would wait itself: the bench takes
 * a reader to a step that works an answer out, or to one put in after another.
 */
const answered = (result: Result) => result !== undefined && !(result.state === "blocked" && result.fetching !== undefined);

/** What the bench says of itself, in the words a reader is told for the parts of a blueprint: the canvas's, or plainer ones a flag asks for. */
function ownSaid({ node, wire, dial, canvas, board }: WorkbenchSaid["words"]) {
  const drawn = `${node.many} and ${wire.many}`;
  return {
    label: "The answers the blueprint gives, and how each is made",
    how: "How is this made?",
    howOf: (title: string) => `${title}: how is this made?`,
    steps: (title: string) => `The steps that make ${title}`,
    head: (count: number, loose: number) =>
      count === 0
        ? `No step makes it: it shows ${dial.a} ${board.on}, as it is turned.`
        : `Made in ${count === 1 ? "one step" : `${count} steps`}, in the order the data flows${loose === 0 ? "" : `, and ${loose === 1 ? "one more that changes" : `${loose} more that change`} no answer`}:`,
    traced: (title: string, number: number, drawnBy: boolean) => `${title} is ${drawnBy ? "drawn" : "worked out"} in step ${number}.`,
    found: (number: number) => `Step ${number} holds it back: what it says under it is why.`,
    folded: (count: number, from: number, to: number) => ({ label: `${count === 1 ? "One step" : `${count} steps`} more, ${from} to ${to}`, about: `Show steps ${from} to ${to}, between these` }),
    these: { label: `Work on these steps as ${node.many}`, about: `${first(canvas.the)} in this place, on the blueprint as it now is: these steps and the rest as ${drawn}` },
    bar: (instead: boolean): BarSaid => ({
      instead: `Work on it as ${drawn}`,
      insteadAbout: `Work on it as ${drawn}: ${canvas.the} in this place, on the blueprint as it now is`,
      helpAbout: "Help: how the answers are made, and changed",
      help: {
        label: "How the answers are made, and changed",
        lines: [
          ["How is this made?", `under a picture or a number ${board.on} unfolds right there the steps that make it, in the order the data flows, and takes you to the step that works it out. Pressed again, or Escape, folds them: one answer's steps are unfolded at a time.`],
          ["Each step", "is a sentence. A word in a box is what the step is told: change it there, and every answer after it is worked out again. Under the step is what it gave."],
          [`A word that is also ${dial.a} ${board.on}`, "is one value in two places: change either, and both change."],
          ["Your own table", `stands ${board.on} where ${dial.a} would: paste yours over it, a row a line, and the answers are worked out again from it.`],
          [`Under the ${dial.many}`, "is what the last change did: what was done, then each figure it changed, as it is now and as it was. ↶ Undo there takes it back."],
          ["Undo, or Ctrl+Z,", "takes back the last change, and Redo, or Ctrl+Shift+Z, does it again. Reset goes back to the blueprint as the page wrote it; beside it is whose the one open is."],
          ["+ Add a step here", "under a step opens what can come after it, in two groups: what changes the rows on their way, which the steps after it then use, and what only looks at them. Where a step asks for a value, each value says what it would keep, and the one under the pointer what the answers would become. Or say in words what you want."],
          ["Applies to", "under a step you put in names the steps that use what it gives: ✕ takes one off it, and that one reads what it read before."],
          ["A step drawn dashed", `changes no answer: what it gives goes to no picture ${board.on}. It stands under each answer whose steps it reads, after them, until a step after it puts what it gives ${board.on}.`],
          ["⋯", "beside a step renames it, takes it out, the steps after it reading what it was handed, or shows the rows it gave."],
          ...(instead ? [[`Work on these steps as ${node.many}`, `under them, or Work on it as ${drawn} over the answers, puts ${canvas.the} in this place, on the blueprint as it now is, where steps are added and taken out by hand. The answers first are a flag away: flags answers on.`] as const] : []),
          ["Examples", "opens another of the page's blueprints here, or one of your own. Your changes to each are kept apart, in this browser."],
          ["Text", "is the blueprint as it is written, to read, copy or write by hand: Apply writes it."],
          ["Link", "copies a link to the blueprint as it now is: whoever opens it sees it so."],
        ],
        keys: [
          ["Ctrl+Z", "takes back the last change, in a box too; Ctrl+Shift+Z, or Ctrl+Y, does it again. On a Mac, ⌘ does what Ctrl does."],
          ["Escape", "closes what is open under a step or over the answers, then folds the steps unfolded."],
        ],
      },
    }),
  };
}

/**
 * A blueprint read from its answers: the board first, as the page wrote it,
 * and under every picture and number How is this made?, which unfolds right
 * there the few steps that make that answer (`chainOf`), in the order its
 * data flows — the middle of a long chain folded — as the steps the list of
 * steps draws, each changed where it stands (`StepCards`): its words in a
 * box, + Add a step here with what can come after it, ⋯ with what else can
 * be done with it. One answer's steps unfolded at a time, the reader taken
 * to the step that works the answer out. In Your own, the reader's table
 * stands on the board where a dial would (`YourTable`). A trial of the
 * going-over David asked for, to make the blueprints trivial for anyone: the
 * same blueprint open, the same board and report under its dials, the same
 * bar, panels and Undo as the list of steps, and the canvas a press away —
 * Work on these steps, under them — on the blueprint as it now is. What a
 * step is called, and the board, are said in the words the reader asked
 * for; the steps themselves in each kind's own sentence.
 */
export class AnswersBench {
  readonly element: HTMLElement;
  private readonly kit: Kit;
  private readonly phrases: WorkbenchSaid;
  private readonly said: ReturnType<typeof ownSaid>;
  /** The blueprint open here: its history, its runs, the reader's own version of it. The bench only draws it, and hands it what hands do. */
  private readonly work: OpenBlueprint;
  private readonly board: BoardView;
  private readonly bar: StepsBar;
  /** Each step of the answer unfolded, drawn as the list of steps draws it, and what is open under it. */
  private readonly cards: StepCards;
  private readonly panel: HowPanel;
  /** The figures of the board, at the top of the window while the answer unfolded is out of view, its steps read further down; none while nothing is unfolded. */
  private strip: AnswersStrip | null = null;
  /** The tables of the reader's own standing on the board, by their node and the input they are written in. */
  private readonly tables = new Map<string, YourTable>();
  /** The answers, and the keyboard's place on the bench when what it was on is gone. */
  private readonly answers: HTMLElement;
  private readonly about = el("p", { class: "bp-about an-about" });
  private readonly status = el("p", { class: "st-status", "aria-live": "polite" });
  /** The answer whose steps are unfolded under it: whether the middle of its chain is shown too, and what was said as it unfolded, said no longer once it is folded. */
  private unfolded: { readonly picture: string; whole: boolean; said: string } | null = null;
  /** Every step of the answer unfolded, the folded ones among them, in order: the numbers its steps are called by. */
  private chain: readonly Step[] = [];
  /** What is pointed at on the board, whose steps are marked while it is. */
  private pointed: string | null = null;
  /**
   * A step the reader was just taken to that has not said what it gave yet:
   * what a run then says under it makes it taller, and the picture of one
   * that draws a new answer, drawn over it, pushes it down. It is brought
   * into view again once it has said it.
   */
  private settling: string | null = null;

  constructor(private readonly setting: BenchSetting) {
    this.phrases = workbenchSaid.in(setting.words);
    this.said = ownSaid(this.phrases.words);
    // The kinds called by their plain titles where the words asked for say so, as the canvas calls them.
    this.kit = setting.words?.plainTitles ? plainKitOf(setting.kit) : setting.kit;
    // Kept without where the nodes stand: the bench places none, and the canvas, asked for instead, tidies what does not say. Each step called as its steps call it, at Undo too: the trend by the figure it works out.
    this.work = new OpenBlueprint({ ...setting, kit: this.kit }, () => this.render(), { positions: false, called: StepCards.calledIn(this.kit) }, setting.words);
    this.board = new BoardView(
      {
        turn: (node, value, done) => this.work.write(node, "value", value, done),
        // What holds a picture back, asked of the board: counted as how it is worked out asked, as every bench counts it.
        find: (node, picture) => {
          this.setting.told?.("traced");
          this.find(node, picture);
        },
        trace: (picture) => this.trace(picture),
        point: (node) => this.point(node),
        pointHow: (picture) => this.point(workedOutBy(this.work.now, this.kit, picture) ?? picture),
        rename: (node, title) => this.work.edit(withTitle(this.work.now, node, title)),
        undo: () => this.work.undo(),
        redo: () => this.work.redo(),
      },
      // Under every picture, How is this made?, which unfolds what makes it under it.
      { ...this.phrases, board: { ...this.phrases.board, how: this.said.how, howOf: this.said.howOf } },
      undefined,
      true,
    );
    this.cards = new StepCards(this.work, this.kit, setting, this.phrases, {
      numberOf: (node) => this.chain.findIndex((step) => step.node === node) + 1,
      bring: (node) => this.bring(node),
      render: () => this.render(),
      home: () => this.answers,
    });
    this.bar = new StepsBar(this.work, this.kit, setting, this.phrases, this.said.bar(setting.instead !== undefined), {
      open: (example) => this.open(example),
      throwAway: (example) => this.throwAway(example),
      renamed: () => this.tellAbout(),
      chosen: () => (this.cards.landed === null ? [] : [this.cards.landed.node]),
    });
    this.panel = new HowPanel({ folded: this.said.folded, ...(setting.instead && { instead: this.said.these }) }, { unfold: () => this.unfoldWhole(), instead: () => this.setting.instead?.() });
    this.answers = el("section", { class: "an-answers", tabindex: -1, "aria-label": this.said.label }, this.board.element);
    // Marked a bench, so the site's prompt, which takes a letter typed anywhere, leaves the keys pressed here to it.
    this.element = el("div", { class: "an-bench", "data-bench": "answers" }, this.bar.element, this.bar.underBar, this.about, this.status, this.answers);
    this.bar.listen(this.element, () => this.dismiss());
    if (this.work.still) this.board.showStill(this.work.still);
    this.tellAbout();
    this.render();
  }

  /** The bench lays itself out: there is nothing to measure once it is on the page. */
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
    // An answer taken away, by Undo or by an agent's blueprint, is unfolded no longer.
    if (this.unfolded && !work.now.nodes.some((node) => node.id === this.unfolded?.picture)) this.forgetUnfolded();
    const cards = work.cards();
    // The board the build wrote stays until the blueprint has run here, so that the pictures do not blink out while it does.
    if (work.ran || !work.still) this.board.show(work.dials(), cards, this.unfolded?.picture ?? null, work.report);
    this.drawTables();
    this.drawHow(cards);
    this.settle();
    this.bar.show();
    this.status.textContent = work.notice;
    if (keyboard) keyboardKept(this.element, this.answers);
  }

  /**
   * Each table of the reader's own — an input a whole table is pasted into,
   * nothing wired into it — standing on the board where a dial would: its
   * name, the box, and what it gave. One value in two places with the step
   * it is written in, where that is unfolded, as a dial is.
   */
  private drawTables(): void {
    const { work, kit } = this;
    const own = work.now.nodes.flatMap((node) =>
      (kit.kinds.get(node.kind)?.inputs ?? []).flatMap((pin) => {
        const { editor } = pin;
        const pasted = typeof editor === "object" && editor.kind === "text" && editor.pasted === true;
        return pasted && !work.now.wires.some((wire) => wire.to.node === node.id && wire.to.pin === pin.name) ? [{ node, pin: pin.name }] : [];
      }),
    );
    const stood = own.flatMap(({ node, pin }) => {
      const editor = work.editorsOf(node).get(pin);
      if (!editor) return [];
      const key = `${node.id}\u0000${pin}`;
      const table = this.tables.get(key) ?? new YourTable(node.id);
      this.tables.set(key, table);
      const { name, gave, trouble } = this.cards.saidOf(node.id);
      table.show({ name, input: { editor, value: node.values[pin], options: { style: "dial", label: "", changed: (value, done) => work.write(node.id, pin, value, done) } }, gave, trouble });
      return [[key, table.element] as const];
    });
    for (const key of [...this.tables.keys()]) if (!stood.some(([kept]) => kept === key)) this.tables.delete(key);
    this.board.stand(stood.map(([, element]) => element));
  }

  /** The steps of the answer unfolded, drawn again in place under it, the middle of a long chain folded until it is asked for; nothing, where nothing is unfolded. */
  private drawHow(cards: readonly Card[]): void {
    const { work, kit } = this;
    const open = this.unfolded;
    const slot = open && this.board.unfoldedIn(open.picture);
    if (!open || !slot) {
      this.chain = [];
      this.cards.draw([], cards);
      this.panel.element.remove();
      return;
    }
    const loose = looseEndsOf(work.now, kit, open.picture);
    const links = chainOf(work.now, kit, open.picture, loose);
    this.chain = links.flatMap((link) => ("folded" in link ? link.folded : [link]));
    const shown = open.whole ? this.chain : links.flatMap((link) => ("folded" in link ? [] : [link]));
    // Every step that stands on its steps and makes no answer changes none, and says so.
    const drawn = this.cards.draw(shown, cards, loose);
    const items: HowLink[] = [];
    for (const link of open.whole ? this.chain : links) {
      if (!("folded" in link)) {
        const element = drawn[shown.indexOf(link)];
        if (element) items.push(element);
      } else if (link.folded[0]) items.push({ folded: link.folded.length, from: this.chain.indexOf(link.folded[0]) + 1 });
    }
    this.panel.show({ label: this.said.steps(this.titleOf(open.picture)), head: this.said.head(this.chain.length - loose.size, loose.size) }, items);
    if (this.panel.element.parentElement !== slot) {
      slot.replaceChildren(this.panel.element);
      this.dropStrip();
      // Watching the button the steps unfolded from: once it is out of view above, so is the answer, and what a change further down does to it is said at the top of the window.
      const how = slot.previousElementSibling;
      this.strip = new AnswersStrip(how instanceof HTMLElement ? how : slot, this.phrases);
      this.panel.element.prepend(this.strip.element);
    }
    this.strip?.show(cards, work.report?.was);
    this.markPointed();
  }

  /** A picture by the title it is drawn under: its own, or its kind's. */
  private titleOf(id: string): string {
    const node = this.work.now.nodes.find((each) => each.id === id);
    return node?.title ?? this.kit.kinds.get(node?.kind ?? "")?.title ?? id;
  }

  /** The steps unfolded under an answer: those that make it (`chainOf`), and those that stand on them and make no answer, which stand nowhere else here (`looseEndsOf`), in the order the data flows, the middle of a long chain folded. */
  private linksOf(picture: string): readonly Link[] {
    const { work, kit } = this;
    return chainOf(work.now, kit, picture, looseEndsOf(work.now, kit, picture));
  }

  /** The steps unfolded under an answer, every one, folded or not, in order. */
  private chainFor(picture: string): readonly Step[] {
    return this.linksOf(picture).flatMap((link) => ("folded" in link ? link.folded : [link]));
  }

  /** Whether a step stands in the folded middle of the steps unfolded under an answer, and is drawn only once they are unfolded whole. */
  private foldedIn(picture: string, node: string): boolean {
    return this.linksOf(picture).some((link) => "folded" in link && link.folded.some((step) => step.node === node));
  }

  // ---- what the board asks of the bench

  /**
   * How an answer is made, asked under it: the steps that make it unfolded
   * there, in place of any other's, and the reader taken to the step that
   * works it out — the trend, for the change each decade — the keyboard on
   * it; counted, as every bench counts how an answer is worked out asked.
   * Asked again, folded.
   */
  private trace(picture: string): void {
    if (this.unfolded?.picture === picture) return this.fold();
    this.setting.told?.("traced");
    this.forgetUnfolded();
    const chain = this.chainFor(picture);
    const id = workedOutBy(this.work.now, this.kit, picture) ?? picture;
    const by = chain.find((step) => step.node === id || step.shown.some((one) => one.node === id));
    // Folded in the middle of a long chain or not: bringing it into view shows the whole chain where it has to.
    this.unfolded = { picture, whole: false, said: "" };
    if (!by) return this.render();
    this.unfolded.said = this.said.traced(this.titleOf(picture), chain.indexOf(by) + 1, by.node === picture);
    this.cards.land(by.node, this.unfolded.said);
  }

  /** The step that holds a picture back, found from the board under that picture: its steps unfolded, and the reader taken to that one, told that what it says is why. */
  private find(node: string, picture: string | undefined): void {
    // Its way is always under the picture it holds back: the board drawn here says which.
    if (!picture) return;
    if (this.unfolded?.picture !== picture) {
      this.forgetUnfolded();
      this.unfolded = { picture, whole: false, said: "" };
    }
    const unfolded = this.unfolded;
    const chain = this.chainFor(picture);
    const step = chain.find((each) => each.node === node || each.shown.some((one) => one.node === node));
    if (!unfolded || !step) return this.render();
    unfolded.said = this.said.found(chain.indexOf(step) + 1);
    this.cards.land(step.node, unfolded.said);
  }

  /**
   * A step brought into view, the page moved no more than it has to, and the
   * keyboard put on it: drawn first where it is not yet — in the folded
   * middle of the chain unfolded, or, put in where it makes another answer
   * than the one unfolded, under that answer, unfolded in its place.
   */
  private bring(node: string): void {
    if (!this.cards.element(node)) {
      const open = this.unfolded;
      if (open && this.chain.some((step) => step.node === node)) open.whole = true;
      else this.unfoldAround(node);
      this.render();
    }
    const step = this.cards.element(node);
    step?.scrollIntoView?.({ block: "nearest" });
    step?.focus({ preventScroll: true });
    this.settling = step && !answered(this.work.evaluation.get(node)) ? node : null;
  }

  /** The step a reader was just taken to brought into view again once it has said what it gave, which it had not as they were taken there: if the keyboard is still on it, since a reader who went elsewhere meanwhile is left where they went. */
  private settle(): void {
    const node = this.settling;
    if (node === null || !answered(this.work.evaluation.get(node))) return;
    this.settling = null;
    const step = this.cards.element(node);
    if (step?.contains(document.activeElement)) step.scrollIntoView?.({ block: "nearest" });
  }

  /** The first answer of the board a step makes, unfolded in place of the one that was: what was said of the step it is unfolded for, said on. */
  private unfoldAround(node: string): void {
    const answer = this.work.cards().find((card) => this.chainFor(card.node).some((step) => step.node === node));
    if (!answer) return;
    if (this.unfolded) this.work.stopSaying(this.unfolded.said);
    this.cards.closeOpen();
    this.dropStrip();
    this.unfolded = { picture: answer.node, whole: this.foldedIn(answer.node, node), said: this.cards.landed?.said ?? "" };
  }

  /** The steps folded in the middle of the chain unfolded shown, the keyboard on the first of them, where the button that showed them stood. */
  private unfoldWhole(): void {
    const open = this.unfolded;
    if (!open) return;
    const folded = this.linksOf(open.picture).find((link) => "folded" in link);
    open.whole = true;
    this.render();
    const at = folded && "folded" in folded ? folded.folded[0]?.node : undefined;
    if (at) this.bring(at);
  }

  /**
   * The answer unfolded folded again. Where the keyboard was among its
   * steps, which may have stood screens under it, the reader is taken back
   * to the answer, all of it brought into view, no further than it has to,
   * and the keyboard put on the button that unfolded them; where it was on
   * that button, pressed again, the page is left where it is.
   */
  private fold(): void {
    const open = this.unfolded;
    if (!open) return;
    const back = this.panel.element.contains(document.activeElement);
    this.forgetUnfolded();
    this.render();
    if (!back) return;
    this.board.reveal(open.picture);
    [...this.board.element.querySelectorAll<HTMLElement>(".wb-how[data-trace]")].find((how) => how.dataset["trace"] === open.picture)?.focus({ preventScroll: true });
  }

  /** Nothing unfolded any more, and nothing said of it: what was open under a step closed, the step a reader was taken to let go of, the strip watching it gone. */
  private forgetUnfolded(): void {
    if (this.unfolded) this.work.stopSaying(this.unfolded.said);
    this.unfolded = null;
    this.cards.closeOpen();
    this.cards.unland();
    this.dropStrip();
  }

  /** The strip that watched the button the steps unfolded from taken away with them: left, it would watch nothing, and go on saying the figures as they were over the next answer's steps. */
  private dropStrip(): void {
    this.strip?.stop();
    this.strip?.element.remove();
    this.strip = null;
  }

  /** What a hand points at on the board — a dial, a picture, a table of the reader's own — marked on the steps unfolded it comes from while it does. */
  private point(node: string | null): void {
    if (node === this.pointed) return;
    this.pointed = node;
    this.markPointed();
  }

  private markPointed(): void {
    const { pointed } = this;
    const dial = pointed === null ? undefined : this.work.dials().find((each) => each.node === pointed);
    const ids = dial ? dial.targets.map((target) => target.node) : pointed === null ? [] : [pointed];
    this.cards.mark(new Set(ids.flatMap((id) => this.chain.find((step) => step.node === id || step.shown.some((one) => one.node === id))?.node ?? [])));
  }

  // ---- letting go

  /**
   * Whatever a hand held in the blueprint open, let go of before another
   * takes its place: a panel open over the answers, the keyboard in it given
   * to them, what is open under a step, and the steps unfolded.
   */
  private forgetHand(): void {
    this.bar.letGo(this.answers);
    this.cards.forget();
    this.forgetUnfolded();
    this.pointed = null;
  }

  /** The last thing opened let go of: what is open under a step, a panel, then the steps unfolded. Says whether there was one: with none, Escape is the page's. */
  private dismiss(): boolean {
    if (this.cards.closeOpen()) return true;
    if (this.bar.close()) return true;
    if (!this.unfolded) return false;
    this.fold();
    return true;
  }

  /** A blueprint of the reader's own thrown away: the one open, left for the page's first, which opens in its place. */
  private throwAway(example: Example): void {
    if (example === this.work.example) this.forgetHand();
    this.work.throwAway(example);
    this.tellAbout();
  }
}
