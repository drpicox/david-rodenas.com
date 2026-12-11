import { withTitle } from "../../../platform/blueprint/withTitle";
import { workedOutBy } from "../../../platform/blueprint/workedOutBy";
import { el } from "../../../platform/browser/el";
import { keyboardKept } from "../../../platform/browser/keyboardKept";
import { AnswersStrip } from "../../../platform/workbench/browser/AnswersStrip";
import { BoardView } from "../../../platform/workbench/browser/BoardView";
import { openExamples } from "../../../platform/workbench/browser/openExamples";
import { openHelp } from "../../../platform/workbench/browser/openHelp";
import { openTextPanel } from "../../../platform/workbench/browser/openTextPanel";
import { keyCommandOf } from "../../../platform/workbench/keyCommandOf";
import { OpenBlueprint } from "../../../platform/workbench/OpenBlueprint";
import { PanelSlot } from "../../../platform/workbench/PanelSlot";
import { plainKitOf } from "../../../platform/workbench/plainKitOf";
import { type WorkbenchSaid, workbenchSaid } from "../../../platform/workbench/workbenchSaid";
import { chainOf } from "../chainOf";
import { choosingAfter } from "../choosingAfter";
import { handsOnTo } from "../handsOnTo";
import { knownAs } from "../knownAs";
import { rowsShownOf } from "../rowsShownOf";
import { stepSaidOf } from "../stepSaidOf";
import { type Step, stepsOf } from "../stepsOf";
import { MapView } from "./MapView";
import { StepCard, type StepShown } from "./StepCard";
import { type ChooserHands, type ChooserSaid, StepChooser } from "./StepChooser";
import { type MenuSaid, StepMenu } from "./StepMenu";

/*
 * What the list is handed and works with, named through the blueprint open
 * rather than from the files that say them: the list stands on the same few
 * pieces as every bench, and the core of the source stays as deep.
 */
type BenchSetting = ConstructorParameters<typeof OpenBlueprint>[0];
type Example = BenchSetting["examples"][number];
type Kit = BenchSetting["kit"];
type Card = ReturnType<OpenBlueprint["cards"]>[number];
type Dial = ReturnType<OpenBlueprint["dials"]>[number];
type InputShown = StepShown["controls"] extends ReadonlyMap<string, infer Shown> ? Shown : never;
type Choosing = ReturnType<typeof choosingAfter>;
type Offer = Parameters<Choosing["put"]>[0];

const PANELS = ["examples", "text", "help"] as const;
type PanelKind = (typeof PANELS)[number];

/** Some names said as a person says them: one, two and three. */
const and = (names: readonly string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? ""));

/** What the list says of itself, in the words a reader is told for the parts of a blueprint: the canvas's, or plainer ones a flag asks for. */
function ownSaid({ node, wire, dial, canvas, board }: WorkbenchSaid["words"]) {
  const drawn = `${node.many} and ${wire.many}`;
  return {
    label: "The steps the blueprint is made of, in the order its data flows",
    head: (count: number) => `How it is made, in ${count === 1 ? "one step" : `${count} steps`}`,
    map: `As ${drawn}`,
    drawing: (nodes: number, wires: number) => `The blueprint as it now is: ${nodes} ${nodes === 1 ? node.one : node.many} and ${wires} ${wires === 1 ? wire.one : wire.many}`,
    instead: `Work on it as ${drawn}`,
    insteadAbout: `Work on it as ${drawn}: ${canvas.the} in this place, on the blueprint as it now is`,
    all: "Show all",
    chain: (title: string, count: number, every: boolean) => (every ? `${title} stands on every step.` : `${title} stands on the ${count === 1 ? "step" : `${count} steps`} lit; the rest stand back.`),
    traced: (title: string, number: number, drawnBy: boolean) => `${title} is ${drawnBy ? "drawn" : "worked out"} in step ${number}, lit with the steps it stands on.`,
    found: (number: number) => `Step ${number} holds it back: what it says under it is why.`,
    helpLabel: "How the steps are read and changed",
    help: (instead: boolean): (readonly [string, string])[] => [
      ["Each step", `is a sentence, in the order the data flows. A word in a box is what the step is told: change it there, and every answer after it is worked out again. Under the step is what it gave, and where it is shown ${board.on}.`],
      [`A word that is also ${dial.a} ${board.on}`, "is one value in two places: change either, and both change."],
      ["How is this worked out?", `under a picture ${board.on} lights the steps it stands on, the rest standing back, and takes you to the step that works it out. Show all, or Escape, brings every step back.`],
      [`Under the ${dial.many}`, "is what the last change did: what was done, then each figure it changed, as it is now and as it was. ↶ Undo there takes it back."],
      ["Undo, or Ctrl+Z,", "takes back the last change, and Redo, or Ctrl+Shift+Z, does it again. Reset goes back to the blueprint as the page wrote it; beside it is whose the one open is."],
      ["+ Add a step here", "under a step opens what can come after it, in two groups: what changes the rows on their way, which the steps after it then use, and what only looks at them. Where a step asks for a value, each value says what it would keep, and the one under the pointer what the answers would become. Or say in words what you want."],
      ["Applies to", "under a step you put in names the steps that use what it gives: ✕ takes one off it, and that one reads what it read before."],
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
    ] as const,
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
  /** Each step drawn, by its node, kept from one drawing to the next so that a control a hand is on stays under it. */
  private readonly cards = new Map<string, StepCard>();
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
  /** Beside Reset, whose the blueprint open is: the page's own, or yours, which Reset takes back to the page's. */
  private readonly whose = el("span", { class: "wb-whose" });
  private readonly keys: Record<PanelKind | "undo" | "redo" | "reset", HTMLButtonElement>;
  private readonly panels = new PanelSlot();
  /** Where a panel opens, as at the canvas: right after the bar, where its last row ends however many rows it wraps to on a phone, so that none covers the button that puts it away; and read next after the bar. */
  private readonly underBar = el("div", { class: "wb-under-bar" });
  /** The picture asked how it is worked out, the step that works it out, and what was said of it: its steps lit until Show all, Escape, or another blueprint. */
  private traced: { readonly picture: string; readonly by: string; readonly said: string } | null = null;
  /** The step a reader was taken to, marked until another is, or every step is shown again; and what was said of it, said there too while the line over the board still says it. */
  private landed: { readonly node: string; readonly said: string } | null = null;
  /** What is pointed at on the board, whose steps are marked while it is. */
  private pointed: string | null = null;
  /** What is open under a step — what can be put in after it, or what else can be done with it — and the blueprint, and the run of it, it was opened on: closed once the blueprint changes, offering again what a newer run offers. */
  private opened: { readonly node: string; readonly chooser?: StepChooser<Offer>; readonly menu?: StepMenu; readonly blueprint: OpenBlueprint["now"]; evaluation: OpenBlueprint["evaluation"] } | null = null;
  /** The steps whose rows are shown under them, until put away or another blueprint is opened. */
  private readonly rowsShown = new Set<string>();
  /** What each step's rows were last drawn as, so that a run that changed nothing of them draws nothing. */
  private readonly rowsDrawn = new Map<string, string>();
  /** What each step gave, as last said under it: said again where what can come after it opens. */
  private readonly gaveOf = new Map<string, string>();

  constructor(private readonly setting: BenchSetting) {
    this.phrases = workbenchSaid.in(setting.words);
    this.said = ownSaid(this.phrases.words);
    // The kinds called by their plain titles where the words asked for say so, as the canvas calls them.
    this.kit = setting.words?.plainTitles ? plainKitOf(setting.kit) : setting.kit;
    // Kept without where the nodes stand: a list places none, and the canvas, asked for instead, tidies what does not say. Each step called as the list calls it, at Undo too: the trend by the figure it works out.
    this.work = new OpenBlueprint({ ...setting, kit: this.kit }, () => this.render(), { positions: false, called: (state, id) => knownAs(state, this.kit, id) }, setting.words);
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

    const key = (name: string, label: string, title: string, act: () => void) => {
      const made = el("button", { type: "button", class: `st-key-${name}`, title }, label);
      made.addEventListener("click", act);
      return made;
    };
    this.keys = {
      examples: key("examples", "Examples", "Open another blueprint here: one of the page's examples, or one of your own", () => this.toggleExamples()),
      undo: key("undo", "↶ Undo", "Undo (Ctrl+Z)", () => this.work.undo()),
      redo: key("redo", "↷ Redo", "Redo (Ctrl+Shift+Z)", () => this.work.redo()),
      reset: key("reset", "Reset", "Reset the blueprint to what the page wrote", () => this.work.reset()),
      text: key("text", "Text", "The blueprint as text, to read, copy or write", () => this.toggleText()),
      help: key("help", "Help", "Help: how the steps are read and changed", () => this.toggleHelp()),
    };
    for (const kind of PANELS) this.keys[kind].setAttribute("aria-expanded", "false");
    const link = key("link", "Link", "Copy a link to the blueprint as it is now", () => void this.share());
    // Offered only where the canvas can be put in its place: by whoever put the list on the page, for a flag.
    const instead = setting.instead ? key("instead", this.said.instead, this.said.insteadAbout, () => this.setting.instead?.()) : null;

    const showAll = el("button", { type: "button", class: "st-all" }, this.said.all);
    showAll.addEventListener("click", () => this.untrace());
    this.chain = el("p", { class: "st-chain", hidden: true }, this.chainSaid, " ", showAll);
    this.column = el("section", { class: "st-steps", tabindex: -1, "aria-label": this.said.label }, this.strip.element, this.head, this.chain, this.list);
    // Marked a bench, so the site's prompt, which takes a letter typed anywhere, leaves the keys pressed here to it.
    this.element = el(
      "div",
      { class: "st-bench", "data-bench": "steps" },
      el("div", { class: "wb-bar", role: "toolbar", "aria-label": "Blueprint" }, this.keys.examples, el("span", { class: "wb-reset" }, this.keys.reset, this.whose), this.keys.undo, this.keys.redo, this.keys.text, link, this.keys.help, instead),
      this.underBar,
      this.about,
      this.status,
      // The board first, as a phone shows it, over the steps: a keyboard and a voice meet the answers, then how they are worked out, in the order the eye does wherever they stand one over the other; side by side, both are in view at once.
      el("div", { class: "st-main" }, el("section", { class: "st-answers" }, this.board.element), this.column),
      // Under both columns, as wide as the bench: what it draws is the answers as much as the steps, and its words are read nearer the size the still draws them.
      this.map.element,
    );
    this.listen();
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
    // What was open under a step was about the blueprint as it stood: another, by any hand, closes it.
    if (this.opened && this.opened.blueprint !== work.now) this.closeOpen();
    const cards = work.cards();
    // The board the build wrote stays until the blueprint has run here, so that the pictures do not blink out while it does.
    if (work.ran || !work.still) {
      this.board.show(work.dials(), cards, this.traced?.picture ?? null, work.report);
      this.strip.show(cards, work.report?.was);
    }
    this.drawSteps(cards);
    this.keys.undo.disabled = !work.canUndo;
    this.keys.redo.disabled = !work.canRedo;
    this.keys.reset.disabled = !work.canReset;
    this.keys.undo.title = work.undoing ? `Undo: ${work.undoing} (Ctrl+Z)` : "Undo (Ctrl+Z)";
    this.keys.redo.title = work.redoing ? `Redo: ${work.redoing} (Ctrl+Shift+Z)` : "Redo (Ctrl+Shift+Z)";
    // Offered while there is another blueprint to open: the page's, or one the reader began.
    this.keys.examples.hidden = work.examples.length < 2;
    const whose = work.whose;
    this.whose.dataset["whose"] = whose.is;
    this.whose.textContent = whose.said;
    this.whose.title = whose.about;
    this.status.textContent = work.notice;
    this.map.show(work.now, this.kit, work.evaluation, this.setting.files.read, this.said.drawing(work.now.nodes.length, work.now.wires.length));
    const open = this.opened;
    // A newer run of the same blueprint, a file come or the first run since it opened, offers what it now can.
    if (open?.chooser && open.evaluation !== work.evaluation) {
      open.evaluation = work.evaluation;
      open.chooser.refresh(this.choosingHands(open.node));
    }
    if (keyboard) keyboardKept(this.element, this.column);
  }

  /** The steps, drawn again in place, in the order the data flows; those the picture asked about lit, the rest standing back. */
  private drawSteps(cards: readonly Card[]): void {
    const { work, kit } = this;
    this.steps = stepsOf(work.now, kit);
    const lit = this.traced ? new Set(chainOf(work.now, kit, this.traced.picture).flatMap((link) => ("folded" in link ? link.folded : [link]).map((step) => step.node))) : null;
    // A dial and the word a step reads it in are one value: each input a dial is wired into is written with the dial.
    const dials = new Map(work.dials().flatMap((dial) => dial.targets.map((target) => [`${target.node}\u0000${target.pin}`, dial] as const)));
    // Each picture of the board by its title, and the figure it shows as it says it, for the step that works it out to say where it is shown.
    const figures = new Map(cards.map((card) => [card.node, { title: card.title, ...(card.painting?.figure && { said: [card.painting.figure.said, card.painting.figure.unit].filter(Boolean).join(" ") }) }]));
    this.head.textContent = this.said.head(this.steps.length);
    const drawn = this.steps.map((step, at) => {
      const card = this.cards.get(step.node) ?? new StepCard(step.node, { add: (opened) => this.openChooser(opened), more: (opened) => this.openMenu(opened) });
      this.cards.set(step.node, card);
      const shown = this.shownOf(step, at + 1, dials, figures);
      this.gaveOf.set(step.node, shown.gave);
      card.show(shown);
      this.showRows(card);
      card.element.classList.toggle("st-dim", lit !== null && !lit.has(step.node));
      card.element.classList.toggle("st-landed", step.node === this.landed?.node);
      return card.element;
    });
    for (const node of [...this.cards.keys()]) if (!this.steps.some((step) => step.node === node)) this.cards.delete(node);
    // Moved only where the order changed: a step moved would lose the keyboard a hand has in it.
    if (drawn.length !== this.list.children.length || drawn.some((element, at) => this.list.children[at] !== element)) this.list.replaceChildren(...drawn);
    this.chain.hidden = lit === null;
    if (this.traced && lit) {
      const count = this.steps.filter((step) => lit.has(step.node)).length;
      this.chainSaid.textContent = this.said.chain(this.titleOf(this.traced.picture), count, count === this.steps.length);
    }
    this.markPointed();
  }

  /** A step as the list shows it: what it says (`stepSaidOf`), and a control for each blank a hand writes — the step's own, or the dial it reads. */
  private shownOf(step: Step, number: number, dials: ReadonlyMap<string, Dial>, figures: Parameters<typeof stepSaidOf>[5]): StepShown {
    const { work, kit } = this;
    const said = stepSaidOf(step, work.now, kit, work.evaluation, this.setting.files.read, figures);
    const node = work.now.nodes.find((each) => each.id === step.node);
    const kind = node && kit.kinds.get(node.kind);
    const controls = new Map<string, InputShown>();
    // Why the reader was taken here, said where they are, as long as the line over the board says it: a screen and more away on a phone.
    const { landed } = this;
    const told = landed?.node === step.node && work.notice === landed.said ? { told: landed.said } : {};
    if (!node || !kind) return { number, controls, ...said, ...told };
    const around = {
      ...(node.title && { name: node.title }),
      ...(work.followable(node.id) && { add: { label: this.said.add, about: this.said.addAbout(number, this.nameOf(node.id)) } }),
      more: this.said.more(number),
      ...this.appliesOf(node.id),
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
        // A list shows what the step reads, as its sentence says it — the column a trend runs along, which it settled on itself — where the canvas would say auto; a field is left empty, saying it in grey, so that rubbing it out goes back to it.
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
    return { number, controls, ...said, ...told, ...around };
  }

  /**
   * What a step the reader put in applies to: each step that reads what it
   * hands on, by the name the reader knows it by, with a ✕ that takes it off
   * where it can be, that one reading again what the step reads, as one
   * edit. Said of no step the page wrote, which would say it of every one.
   */
  private appliesOf(id: string): Pick<StepShown, "applies"> {
    const { work, kit } = this;
    const node = work.now.nodes.find((each) => each.id === id);
    if (!node || kit.kinds.get(node.kind)?.role !== "step" || work.original.nodes.some((each) => each.id === id && each.kind === node.kind)) return {};
    const from = this.nameOf(work.now.wires.find((wire) => wire.to.node === id && kit.kinds.get(work.now.nodes.find((each) => each.id === wire.from.node)?.kind ?? "")?.role !== "dial")?.from.node ?? "");
    const to = handsOnTo(work.now, kit, id).map((reader) => {
      const { off } = reader;
      return { name: reader.name, ...(off && { off: { about: this.said.offAbout(reader.name, from), act: () => this.takeOff(id, off, this.said.readsAgain(reader.name, from)) } }) };
    });
    return { applies: { said: to.length > 0 ? this.said.applies : this.said.appliesNone, to } };
  }

  /** A step taken off one a reader put in, as one edit, the keyboard kept on the step it was taken off. */
  private takeOff(step: string, off: OpenBlueprint["now"], said: string): void {
    this.work.edit(off, said);
    this.cards.get(step)?.element.focus({ preventScroll: true });
  }

  /** A picture by the title it is drawn under: its own, or its kind's. */
  private titleOf(id: string): string {
    const node = this.work.now.nodes.find((each) => each.id === id);
    return node?.title ?? this.kit.kinds.get(node?.kind ?? "")?.title ?? id;
  }

  /** A step by the name a reader knows it by (`knownAs`), the one the list calls it by wherever it names it, and the one renaming it writes over: its own title, or, with none, a trend by the figures it works out. */
  private nameOf(id: string): string {
    return knownAs(this.work.now, this.kit, id);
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
    this.landed = { node: by.node, said };
    this.work.tell(said);
    this.land(by.node);
  }

  /** The step that holds a picture back, found from the board: the reader taken to it, and told that what it says is why. */
  private find(node: string): void {
    const step = this.stepOf(node);
    if (!step) return;
    const said = this.said.found(this.steps.indexOf(step) + 1);
    this.landed = { node: step.node, said };
    this.work.tell(said);
    this.land(step.node);
  }

  /** A step brought into view, the page moved no more than it has to, and the keyboard put on it, as on whatever a reader is taken to. */
  private land(node: string): void {
    const step = this.cards.get(node)?.element;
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
    this.landed = null;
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
    const at = new Set((dial ? dial.targets.map((target) => target.node) : pointed === null ? [] : [pointed]).flatMap((id) => this.stepOf(id)?.node ?? []));
    for (const [node, card] of this.cards) card.element.classList.toggle("st-pointed", at.has(node));
  }

  // ---- what opens under a step

  /** What can be put in after a step, opened at its foot, in place of anything else open under a step; pressed again, put away. */
  private openChooser(card: StepCard): void {
    const was = this.opened;
    this.closeOpen();
    if (was?.node === card.node && was.chooser) return;
    const number = this.steps.findIndex((step) => step.node === card.node) + 1;
    const chooser = new StepChooser(card.after, this.choosingHands(card.node), this.said.chooser(number));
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
    const number = this.steps.findIndex((step) => step.node === node) + 1;
    return {
      at: this.said.at(number, this.nameOf(node), this.gaveOf.get(node) ?? ""),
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
    this.landed = { node: made.node, said };
    this.work.tell(said);
    this.land(made.node);
  }

  /** What else can be done with a step, opened under what it gave, in place of anything else open under a step; pressed again, put away. */
  private openMenu(card: StepCard): void {
    const was = this.opened;
    this.closeOpen();
    if (was?.node === card.node && was.menu) return;
    const { node } = card;
    const number = this.steps.findIndex((step) => step.node === node) + 1;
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
          this.render();
        },
        closed: () => this.closeOpen(),
      },
      this.said.menu(number, name, gives ? this.rowsShown.has(node) : undefined),
    );
    this.opened = { node, menu, blueprint: this.work.now, evaluation: this.work.evaluation };
    card.more.setAttribute("aria-expanded", "true");
  }

  /** What is open under a step put away, the keyboard given back to the button that opened it. Says whether there was one. */
  private closeOpen(): boolean {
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
   * A step taken out, the chain it stood in joined again, as the canvas
   * takes a node out (`takeOut`): said, by the names the steps had before it
   * went, and the keyboard on the step that now stands where it stood.
   */
  private takeOut(node: string): void {
    this.closeOpen();
    const at = this.steps.findIndex((step) => step.node === node);
    const names = new Map(this.work.now.nodes.map((each) => [each.id, this.nameOf(each.id)]));
    const named = (id: string) => names.get(id) ?? id;
    const { joined, dials } = this.work.takeOut([node]);
    const said =
      joined.length > 0
        ? this.phrases.takenOut([named(node)], joined.map(({ from, readers }) => ({ from: named(from), readers: readers.map(named) })), dials.map(named))
        : this.said.takenAway(named(node), dials.map(named));
    const there = this.steps[Math.min(at, this.steps.length - 1)];
    // Said at the step that now stands where it stood too, as where a reader is taken: on a phone the line over the steps is screens away.
    if (there) this.landed = { node: there.node, said };
    this.work.tell(said);
    (there ? this.cards.get(there.node)?.element : this.column)?.focus({ preventScroll: true });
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

  // ---- the bar

  /**
   * Whatever a hand held in the blueprint open, let go of before another
   * takes its place: a panel open over the list, the keyboard in it given to
   * the steps, and the steps an answer stands on, lit.
   */
  private forgetHand(): void {
    if (this.element.querySelector(".wb-examples, .wb-text, .wb-help")?.contains(document.activeElement)) this.column.focus({ preventScroll: true });
    this.panels.close();
    this.closeOpen();
    this.rowsShown.clear();
    this.forgetTrace();
    this.pointed = null;
  }

  /** The last thing opened let go of: what is open under a step, a panel, then the steps an answer stands on, lit. Says whether there was one: with none, Escape is the page's. */
  private dismiss(): boolean {
    if (this.closeOpen()) return true;
    if (this.panels.close()) return true;
    if (this.traced) {
      this.untrace();
      return true;
    }
    if (this.landed === null) return false;
    this.landed = null;
    this.render();
    return true;
  }

  /** A panel opened over the list in place of any other, or, its button pressed again, put away: however it closes, its button says whether it is open. */
  private toggle(kind: PanelKind, show: (closed: () => void) => () => void): void {
    const button = this.keys[kind];
    this.panels.toggle(kind, show, (open) => button.setAttribute("aria-expanded", String(open)));
  }

  private toggleExamples(): void {
    const { work } = this;
    this.toggle("examples", (closed) =>
      openExamples(this.underBar, work.examples, work.example, (example) => this.open(example), closed, (example) => work.mine(example), {
        isYours: (example) => work.isYours(example),
        rename: (example, title) => {
          work.rename(example, title);
          this.tellAbout();
        },
        throwAway: (example) => this.throwAway(example),
      }),
    );
  }

  /** A blueprint of the reader's own thrown away: the one open, left for the page's first, which opens in its place. */
  private throwAway(example: Example): void {
    if (example === this.work.example) this.forgetHand();
    this.work.throwAway(example);
    this.tellAbout();
  }

  private toggleText(): void {
    this.toggle("text", (closed) =>
      openTextPanel(this.underBar, { text: this.work.text(), draft: this.work.draft, kit: this.kit, chosen: this.landed === null ? [] : [this.landed.node] }, { applied: (text) => void this.work.rewrite(text), kept: (draft) => this.work.keep(draft) }, closed, this.phrases),
    );
    if (this.panels.kind === "text") this.setting.told?.("text");
  }

  private toggleHelp(): void {
    this.toggle("help", (closed) => openHelp(this.underBar, { label: this.said.helpLabel, lines: this.said.help(this.setting.instead !== undefined), keys: this.said.keys }, closed));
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

  private listen(): void {
    this.element.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        // One thing let go of, in the order every bench keeps; with nothing left, Escape is the page's.
        if (!event.defaultPrevented && !event.isComposing && this.dismiss()) event.preventDefault();
        return;
      }
      // Undo and Redo are the list's wherever the keyboard is on it, a field among them: what was typed there is one step, which Undo takes back whole. A panel over it, and a form — a step's new name being written — keep every key: what is written there is not the blueprint until it is applied.
      const within = (selector: string) => {
        const found = (event.target as Element).closest(selector);
        return found !== null && found !== this.element;
      };
      const command = keyCommandOf(event, within("[role=dialog], form") ? "panel" : within("input, select, textarea, [contenteditable]") ? "field" : "canvas");
      if (command === "undo") this.work.undo();
      else if (command === "redo") this.work.redo();
      else return;
      event.preventDefault();
    });
  }
}
