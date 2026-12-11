import { withTitle } from "../../../platform/blueprint/edits/withTitle";
import { el } from "../../../platform/browser/el";
import type { OpenBlueprint } from "../../../platform/workbench/OpenBlueprint";
import { choosingAfter } from "../chooser/choosingAfter";
import { handsOnTo } from "../handsOnTo";
import { knownAs } from "../said/knownAs";
import { rowsShownOf } from "../said/rowsShownOf";
import { stepSaidOf } from "../said/stepSaidOf";
import type { Step } from "../stepsOf";
import { StepCard, type StepShown } from "./StepCard";
import { type ChooserHands, type ChooserSaid, StepChooser } from "./StepChooser";
import { type MenuSaid, StepMenu } from "./StepMenu";

/*
 * What the steps are handed and work with, named through the blueprint open
 * rather than from the files that say them: they stand on the same few
 * pieces as every bench, and the core of the source stays as deep.
 */
type BenchSetting = ConstructorParameters<typeof OpenBlueprint>[0];
type Kit = BenchSetting["kit"];
type Called = NonNullable<NonNullable<ConstructorParameters<typeof OpenBlueprint>[2]>["called"]>;
type Card = ReturnType<OpenBlueprint["cards"]>[number];
type Dial = ReturnType<OpenBlueprint["dials"]>[number];
type InputShown = StepShown["controls"] extends ReadonlyMap<string, infer Shown> ? Shown : never;
type Choosing = ReturnType<typeof choosingAfter>;
type Offer = Parameters<Choosing["put"]>[0];

/**
 * What the steps say of what was done to them, in the words the bench they
 * stand on is told: as much of the frame's phrases as is said here, written
 * out rather than named, so that the phrasebook every bench and the canvas
 * share is not needed by one more file at the core of the source.
 */
interface Phrases {
  readonly words: { readonly dial: { readonly done: string }; readonly board: { readonly on: string } };
  readonly next: { readonly shown: (what: string) => string };
  readonly report: { readonly figure: (title: string, now: string, was?: string) => string; readonly stopped: (titles: readonly string[]) => string };
  readonly added: (what: string, from: readonly string[]) => string;
  readonly putAfter: (what: string, after: string, readers: readonly string[]) => string;
  readonly takenOut: (what: readonly string[], joined: readonly { readonly from: string; readonly readers: readonly string[] }[], dials?: readonly string[]) => string;
}

/** Some names said as a person says them: one, two and three. */
const and = (names: readonly string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? ""));

/** What a step says, wherever it is drawn, in the words a reader is told for the parts of a blueprint: the canvas's, or plainer ones a flag asks for. */
function cardsSaid({ dial, board }: Phrases["words"]) {
  return {
    add: "+ Add a step here",
    addAbout: (number: number, name: string) => `Add a step here, after step ${number}: ${name}`,
    more: (number: number) => `More of step ${number}: rename it, take it out, see its rows`,
    at: (number: number, name: string, gave: string) => `After step ${number}, ${name}${gave ? ` — ${gave}` : ""}`,
    chooser: (number: number): ChooserSaid => ({
      label: `Add a step after step ${number}`,
      close: "Close: add nothing here (Escape)",
      change: ["Change the rows on their way", "what comes after uses them"],
      look: ["Look at them here", "nothing after changes"],
      uses: "Will use them:",
      words: "or say what you want:",
      hint: "filter, average, chart…",
      none: "Nothing here is called that: try filter, average or chart.",
      nothing: "Nothing can come after this step here.",
      back: "← Other steps",
      would: (value: string, answers: string) => `${value} → ${answers}`,
      cannot: (label: string, why: string) => `“${label}” cannot come here: ${why}.`,
      gives: (gives: string) => `It would give ${gives}.`,
      put: "Put it in",
    }),
    /** A step taken out that leaves no chain to join again — a picture, a trend whose line a chart drew — and the dials that turned only it, gone with it: said without the wires the canvas says it with, which a list never shows. */
    takenAway: (what: string, dials: readonly string[]) => `${what} taken out${dials.length > 0 ? `, and with it ${and(dials)}, which ${dial.done} nothing else` : ""}. Undo brings ${dials.length > 0 ? "them" : "it"} back.`,
    applies: "Applies to",
    appliesNone: "Nothing after it uses what it gives.",
    /** A step on the way to no picture, as the canvas's help says of a node drawn dashed. */
    quiet: `Changes no answer: what it gives goes to no picture ${board.on}.`,
    offAbout: (reader: string, from: string) => `Take ${reader} off this step: it reads ${from} again`,
    readsAgain: (reader: string, from: string) => `${reader} reads ${from} again`,
    menu: (number: number, name: string, rows: boolean | undefined): MenuSaid => ({
      label: `Step ${number}, ${name}`,
      rename: "Rename…",
      name: `A name for step ${number}`,
      renamed: "Rename",
      cancel: "Cancel",
      close: "Close this menu",
      takeOut: ["Take it out", `Take step ${number} out: what read it reads what it was handed`],
      ...(rows !== undefined && { rows: rows ? "Put its rows away" : "See its rows" }),
    }),
    noRows: "It has given no rows yet.",
  };
}

/** What steps drawn as cards ask of the bench they stand on, which draws them where it reads them. */
export interface StepsAround {
  /** The number a step is called by where it is drawn: its place among the steps drawn there. */
  numberOf(node: string): number;
  /** A step brought into view, as the page moves no more than it has to, and the keyboard put on it: one a reader was taken to, or one just put in, which the bench may first have to draw. */
  bring(node: string): void;
  /** Drawn again, as the bench draws itself: a step's rows shown, or put away. */
  render(): void;
  /** Where the keyboard goes where the step it was on is gone. */
  home(): HTMLElement;
}

/**
 * The steps of the blueprint open, each drawn as a card (`StepCard`),
 * wherever a bench reads them: its sentence, whose words in a box are what
 * the step is told, changed there — a dial's, the dial — what it gave, and
 * where the board shows it. Under each, what can be put in after it
 * (`StepChooser`) and what else can be done with it (`StepMenu`), one at a
 * time; what a step a reader put in applies to, each taken off by its ✕;
 * and the rows it gave, while they are asked for. Kept from one drawing to
 * the next, by node, so that a control a hand is on stays under it.
 */
export class StepCards {
  private readonly said: ReturnType<typeof cardsSaid>;
  /** Each step drawn, by its node. */
  private readonly cards = new Map<string, StepCard>();
  /** The steps as last drawn, in order. */
  private drawn: readonly Step[] = [];
  /** The step a reader was taken to, marked until another is, or it is let go of; and what was said of it, said there too while the line over the board still says it. */
  private taken: { readonly node: string; readonly said: string } | null = null;
  /** What is open under a step — what can be put in after it, or what else can be done with it — and the blueprint, and the run of it, it was opened on: closed once the blueprint changes, offering again what a newer run offers. */
  private opened: { readonly node: string; readonly chooser?: StepChooser<Offer>; readonly menu?: StepMenu; readonly blueprint: OpenBlueprint["now"]; evaluation: OpenBlueprint["evaluation"] } | null = null;
  /** The steps whose rows are shown under them, until put away or another blueprint is opened. */
  private readonly rowsShown = new Set<string>();
  /** What each step's rows were last drawn as, so that a run that changed nothing of them draws nothing. */
  private readonly rowsDrawn = new Map<string, string>();
  /** What each step gave, as last said under it: said again where what can come after it opens. */
  private readonly gaveOf = new Map<string, string>();

  constructor(
    private readonly work: OpenBlueprint,
    private readonly kit: Kit,
    private readonly setting: BenchSetting,
    private readonly phrases: Phrases,
    private readonly around: StepsAround,
  ) {
    this.said = cardsSaid(phrases.words);
  }

  /** The step a reader was taken to, and why: none, once let go of. */
  get landed(): { readonly node: string; readonly said: string } | null {
    return this.taken;
  }

  /**
   * The steps given drawn, in their order, each as its card, the cards of
   * any other let go of; and their elements, for the bench to stand where it
   * reads them.
   *
   * @param quiet the steps among them that change no answer, which the bench says, knowing which steps it reads: said so, each drawn dashed, as every place that draws a step marks them
   */
  draw(steps: readonly Step[], cards: readonly Card[], quiet: ReadonlySet<string> = new Set()): HTMLLIElement[] {
    const { work } = this;
    this.drawn = steps;
    // What was open under a step was about the blueprint as it stood: another, by any hand, closes it.
    if (this.opened && this.opened.blueprint !== work.now) this.closeOpen();
    // A dial and the word a step reads it in are one value: each input a dial is wired into is written with the dial.
    const dials = new Map(work.dials().flatMap((dial) => dial.targets.map((target) => [`${target.node}\u0000${target.pin}`, dial] as const)));
    // Each picture of the board by its title, and the figure it shows as it says it, for the step that works it out to say where it is shown.
    const figures = new Map(cards.map((card) => [card.node, { title: card.title, ...(card.painting?.figure && { said: [card.painting.figure.said, card.painting.figure.unit].filter(Boolean).join(" ") }) }]));
    const elements = steps.map((step) => {
      const card = this.cards.get(step.node) ?? new StepCard(step.node, { add: (opened) => this.openChooser(opened), more: (opened) => this.openMenu(opened) });
      this.cards.set(step.node, card);
      const shown = this.shownOf(step, this.around.numberOf(step.node), dials, figures, quiet.has(step.node));
      this.gaveOf.set(step.node, shown.gave);
      card.show(shown);
      this.showRows(card);
      card.element.classList.toggle("st-landed", step.node === this.taken?.node);
      return card.element;
    });
    for (const node of [...this.cards.keys()]) if (!steps.some((step) => step.node === node)) this.cards.delete(node);
    const open = this.opened;
    // A newer run of the same blueprint, a file come or the first run since it opened, offers what it now can.
    if (open?.chooser && open.evaluation !== work.evaluation) {
      open.evaluation = work.evaluation;
      open.chooser.refresh(this.choosingHands(open.node));
    }
    return elements;
  }

  /**
   * How the blueprint open calls a step wherever it names one — at Undo, at
   * Redo, in the line under the dials — as the steps call it (`knownAs`):
   * the trend by the figure it works out. Handed to the blueprint open as a
   * bench makes it, before its steps are.
   */
  static calledIn(kit: Kit): Called {
    return (state, id) => knownAs(state, kit, id);
  }

  /** What a step is called, wherever it is named (`knownAs`), and what it gave, as its card says it: for a bench that stands it elsewhere too, a table of the reader's own on the board. */
  saidOf(node: string): { readonly name: string; readonly gave: string; readonly trouble: boolean } {
    const { work, kit } = this;
    const { gave, trouble } = stepSaidOf({ node, shown: [] }, work.now, kit, work.evaluation, this.setting.files.read, new Map());
    return { name: this.nameOf(node), gave, trouble };
  }

  /** A step's card as drawn, by its node: none, for one not drawn. */
  element(node: string): HTMLLIElement | undefined {
    return this.cards.get(node)?.element;
  }

  /** The steps a hand points at elsewhere marked, while it does: those a dial on the board turns, or that a picture comes from. */
  mark(nodes: ReadonlySet<string>): void {
    for (const [node, card] of this.cards) card.element.classList.toggle("st-pointed", nodes.has(node));
  }

  /** The reader taken to a step, and told why, there and over the board: brought into view, the keyboard on it. */
  land(node: string, said: string): void {
    this.taken = { node, said };
    this.work.tell(said);
    this.around.bring(node);
  }

  /** The step a reader was taken to let go of. Says whether there was one. */
  unland(): boolean {
    const was = this.taken !== null;
    this.taken = null;
    return was;
  }

  /** Whatever a hand held let go of, before another blueprint takes the place of this one: what is open under a step, and the rows shown. */
  forget(): void {
    this.closeOpen();
    this.rowsShown.clear();
  }

  /** What is open under a step put away, the keyboard given back to the button that opened it. Says whether there was one. */
  closeOpen(): boolean {
    const open = this.opened;
    if (!open) return false;
    this.opened = null;
    open.chooser?.close();
    open.menu?.close();
    const card = this.cards.get(open.node);
    card?.add.setAttribute("aria-expanded", "false");
    card?.more.setAttribute("aria-expanded", "false");
    return true;
  }

  /**
   * A step as it is drawn: what it says (`stepSaidOf`), and a control for
   * each blank a hand writes — the step's own, or the dial it reads; and,
   * where it changes no answer, so, unless what it says is trouble, which is
   * said alone, as the canvas says it, being what to mend first.
   */
  private shownOf(step: Step, number: number, dials: ReadonlyMap<string, Dial>, figures: Parameters<typeof stepSaidOf>[5], quiet: boolean): StepShown {
    const { work, kit } = this;
    const said = stepSaidOf(step, work.now, kit, work.evaluation, this.setting.files.read, figures);
    const quietSaid = quiet && !said.trouble ? { quiet: this.said.quiet } : {};
    const node = work.now.nodes.find((each) => each.id === step.node);
    const kind = node && kit.kinds.get(node.kind);
    const controls = new Map<string, InputShown>();
    // Why the reader was taken here, said where they are, as long as the line over the board says it: a screen and more away on a phone.
    const { taken } = this;
    const told = taken?.node === step.node && work.notice === taken.said ? { told: taken.said } : {};
    if (!node || !kind) return { number, controls, ...said, ...quietSaid, ...told };
    const around = {
      ...(node.title && { name: node.title }),
      ...(work.followable(node.id) && { add: { label: this.said.add, about: this.said.addAbout(number, this.nameOf(node.id)) } }),
      more: this.said.more(number),
      ...this.appliesOf(node.id, quiet),
    };
    const editors = work.editorsOf(node);
    // What it settled on, as its last run did while it waits for a file: the column a trend runs along does not flicker to auto and back as a station's data comes.
    const result = work.evaluation.get(node.id);
    const ran = result?.state === "done" ? result : result && "was" in result ? result.was : undefined;
    const settled = ran?.settled ?? {};
    // A blank the sentence says nowhere but in a part said once it holds something, the only place a box for it stands: with nothing chosen, the step does without it, and the part is not said.
    const onlyInPart = (name: string) => !said.parts.some((part) => "blank" in part && part.blank === name);
    for (const pin of kind.inputs) {
      const dial = dials.get(`${node.id}\u0000${pin.name}`);
      const editor = editors.get(pin.name);
      if (dial) {
        // What the dial holds as it is written, nothing where a hand rubbed it out: the board says nothing as 0, which a field a hand is typing in would put under the caret.
        const value = work.now.nodes.find((each) => each.id === dial.node)?.values["value"];
        controls.set(pin.name, { editor: dial.editor, value, options: { style: "inline", label: dial.label, changed: (written, done) => work.write(dial.node, "value", written, done) } });
      } else if (editor && !work.now.wires.some((wire) => wire.to.node === node.id && wire.to.pin === pin.name)) {
        // A step shows what it reads, as its sentence says it — the column a trend runs along, which it settled on itself — where the canvas would say auto; a field is left empty, saying it in grey, so that rubbing it out goes back to it.
        const picked = editor.kind === "choice" || editor.kind === "flag";
        const shown = settled[pin.name] ?? pin.initial;
        // Picked only where the list offers it: while a file comes, a list of the columns it will be handed has none, and a value it does not hold would leave it empty.
        const offered = editor.kind === "flag" || (editor.kind === "choice" && editor.choices.some((choice) => choice.value === String(shown)));
        controls.set(pin.name, {
          editor,
          value: node.values[pin.name] ?? (offered ? shown : undefined),
          options: {
            style: "inline",
            optional: pin.optional === true || (!picked && pin.initial !== undefined),
            // A choice of nothing is what the step then does: chooses for itself, saying what, or does without, and is called nothing, not auto — faint unless, and no column.
            ...(shown !== undefined ? { settled: String(shown) } : onlyInPart(pin.name) ? { nothing: "" } : {}),
            label: pin.label || pin.name,
            changed: (value, done) => work.write(node.id, pin.name, value, done),
          },
        });
      }
    }
    return { number, controls, ...said, ...quietSaid, ...told, ...around };
  }

  /**
   * What a step the reader put in applies to: each step that reads what it
   * hands on, by the name the reader knows it by, with a ✕ that takes it off
   * where it can be, that one reading again what the step reads, as one
   * edit. Said of no step the page wrote, which would say it of every one;
   * nor of one nothing reads that changes no answer, which says that.
   */
  private appliesOf(id: string, quiet: boolean): Pick<StepShown, "applies"> {
    const { work, kit } = this;
    const node = work.now.nodes.find((each) => each.id === id);
    if (!node || kit.kinds.get(node.kind)?.role !== "step" || work.original.nodes.some((each) => each.id === id && each.kind === node.kind)) return {};
    const from = this.nameOf(work.now.wires.find((wire) => wire.to.node === id && kit.kinds.get(work.now.nodes.find((each) => each.id === wire.from.node)?.kind ?? "")?.role !== "dial")?.from.node ?? "");
    const to = handsOnTo(work.now, kit, id).map((reader) => {
      const { off } = reader;
      return { name: reader.name, ...(off && { off: { about: this.said.offAbout(reader.name, from), act: () => this.takeOff(id, off, this.said.readsAgain(reader.name, from)) } }) };
    });
    if (to.length === 0 && quiet) return {};
    return { applies: { said: to.length > 0 ? this.said.applies : this.said.appliesNone, to } };
  }

  /** A step taken off one a reader put in, as one edit, the keyboard kept on the step it was taken off. */
  private takeOff(step: string, off: OpenBlueprint["now"], said: string): void {
    this.work.edit(off, said);
    this.cards.get(step)?.element.focus({ preventScroll: true });
  }

  /** A step by the name a reader knows it by (`knownAs`), the one it is called by wherever it is named, and the one renaming it writes over: its own title, or, with none, a trend by the figures it works out. */
  private nameOf(id: string): string {
    return knownAs(this.work.now, this.kit, id);
  }

  /** What can be put in after a step, opened at its foot, in place of anything else open under a step; pressed again, put away. */
  private openChooser(card: StepCard): void {
    const was = this.opened;
    this.closeOpen();
    if (was?.node === card.node && was.chooser) return;
    // The button takes the keyboard first, for the chooser to give it back there as it closes: a press gave it none in Safari or on a phone.
    card.add.focus({ preventScroll: true });
    const chooser = new StepChooser(card.after, this.choosingHands(card.node), this.said.chooser(this.around.numberOf(card.node)));
    this.opened = { node: card.node, chooser, blueprint: this.work.now, evaluation: this.work.evaluation };
    card.add.setAttribute("aria-expanded", "true");
  }

  /** What the chooser after a step is handed: what can come after it on the blueprint as it last ran (`choosingAfter`), said in the reader's words, and putting one in. */
  private choosingHands(node: string): ChooserHands<Offer> {
    const { work, kit } = this;
    const choosing = choosingAfter(work.now, kit, work.evaluation, node, (flag) => this.setting.isOn?.(flag) === true);
    const outputs = kit.kinds.get(work.now.nodes.find((each) => each.id === node)?.kind ?? "")?.outputs ?? [];
    // A figure shown is offered in the words the reader is told for where the answers stand, as the canvas offers it.
    const said = (offer: Offer): Offer => (offer.kind === "readout" ? { ...offer, label: this.phrases.next.shown(outputs.find((output) => output.name === offer.from)?.label ?? offer.from) } : offer);
    return {
      at: this.said.at(this.around.numberOf(node), this.nameOf(node), this.gaveOf.get(node) ?? ""),
      readers: choosing.readers,
      offers: (words, readers) => {
        const { change, look, refused } = choosing.offers(words, readers);
        return { change: change.map(said), look: look.map(said), refused };
      },
      tried: (offer, readers, written) => choosing.tried(offer, readers, written),
      values: (offer, readers) => choosing.values(offer, readers),
      answer: (offer, readers, written) =>
        choosing
          .answers(offer, readers, written)
          .map((answer) => (answer.said === undefined ? this.phrases.report.stopped([answer.title]) : this.phrases.report.figure(answer.title, answer.said, answer.was)))
          .join(" "),
      put: (offer, readers, written) => this.put(choosing, node, offer, readers, written),
      foundNothing: () => this.setting.told?.("search-none"),
      closed: () => this.closeOpen(),
    };
  }

  /**
   * A step put in after another, as chosen, as one edit, which one Undo takes
   * back whole: handed on to the steps ticked, its value written. Said, and
   * the reader taken to it, the keyboard on it, its line saying there what
   * reads it now. Tried first, as the chooser could not try every offer in
   * time: where it would fail, or make a step that answers now fail, it is
   * not put in, and why is handed back for the chooser to say.
   */
  private put(choosing: Choosing, after: string, offer: Offer, readers: readonly string[], written?: Readonly<Record<string, string>>): string | undefined {
    const tried = choosing.tried(offer, readers, written);
    if (tried && "cannot" in tried) return tried.cannot;
    const made = choosing.put(offer, readers, written);
    if (!made) return undefined;
    this.closeOpen();
    const what = this.kit.kinds.get(offer.kind)?.title ?? offer.kind;
    const reads = choosing.readers.filter((reader) => made.blueprint.wires.some((wire) => wire.from.node === made.node && wire.to.node === reader.node)).map((reader) => reader.name);
    const said = reads.length > 0 ? this.phrases.putAfter(what, this.nameOf(after), reads) : this.phrases.added(what, [this.nameOf(after)]);
    this.work.edit(made.blueprint);
    this.land(made.node, said);
  }

  /** What else can be done with a step, opened under what it gave, in place of anything else open under a step; pressed again, put away. */
  private openMenu(card: StepCard): void {
    const was = this.opened;
    this.closeOpen();
    if (was?.node === card.node && was.menu) return;
    // As the chooser's button does: the menu gives the keyboard back to what had it.
    card.more.focus({ preventScroll: true });
    const { node } = card;
    const gives = this.kit.kinds.get(this.work.now.nodes.find((each) => each.id === node)?.kind ?? "")?.outputs.some((output) => output.type === "table") === true;
    const name = this.nameOf(node);
    const menu = new StepMenu(
      card.under,
      name,
      {
        rename: (title) => {
          this.closeOpen();
          // A name written as it was, the one it is already called by, changes nothing: no edit, which Undo would take back to no end.
          if (title.trim() !== name) this.work.edit(withTitle(this.work.now, node, title));
          this.cards.get(node)?.element.focus({ preventScroll: true });
        },
        takeOut: () => this.takeOut(node),
        rows: () => {
          this.closeOpen();
          if (!this.rowsShown.delete(node)) this.rowsShown.add(node);
          this.around.render();
        },
        closed: () => this.closeOpen(),
      },
      this.said.menu(this.around.numberOf(node), name, gives ? this.rowsShown.has(node) : undefined),
    );
    this.opened = { node, menu, blueprint: this.work.now, evaluation: this.work.evaluation };
    card.more.setAttribute("aria-expanded", "true");
  }

  /**
   * A step taken out, the chain it stood in joined again, as the canvas
   * takes a node out (`takeOut`): said, by the names the steps had before it
   * went, and the keyboard on the step that now stands where it stood.
   */
  private takeOut(node: string): void {
    this.closeOpen();
    const at = this.drawn.findIndex((step) => step.node === node);
    const names = new Map(this.work.now.nodes.map((each) => [each.id, this.nameOf(each.id)]));
    const named = (id: string) => names.get(id) ?? id;
    const { joined, dials } = this.work.takeOut([node]);
    const said =
      joined.length > 0
        ? this.phrases.takenOut([named(node)], joined.map(({ from, readers }) => ({ from: named(from), readers: readers.map(named) })), dials.map(named))
        : this.said.takenAway(named(node), dials.map(named));
    const there = this.drawn[Math.min(at, this.drawn.length - 1)];
    // Said at the step that now stands where it stood too, as where a reader is taken: on a phone the line over the steps is screens away.
    if (there) this.taken = { node: there.node, said };
    this.work.tell(said);
    (there ? this.cards.get(there.node)?.element : this.around.home())?.focus({ preventScroll: true });
  }

  /** The rows a step gave, under it while they are asked for (`rowsShownOf`); drawn again only once they change. */
  private showRows(card: StepCard): void {
    const { node } = card;
    const shown = card.under.querySelector<HTMLElement>(".st-rows");
    if (!this.rowsShown.has(node)) {
      shown?.remove();
      this.rowsDrawn.delete(node);
      return;
    }
    const rows = shown ?? card.under.appendChild(el("div", { class: "st-rows" }));
    const html = rowsShownOf(this.kit, this.work.now.nodes.find((each) => each.id === node)?.kind ?? "", this.work.evaluation.get(node));
    if (html === null) {
      rows.textContent = this.said.noRows;
      this.rowsDrawn.delete(node);
    } else if (this.rowsDrawn.get(node) !== html) {
      rows.innerHTML = html;
      this.rowsDrawn.set(node, html);
    }
  }
}
