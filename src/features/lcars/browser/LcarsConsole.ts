import type { Example } from "../../../platform/blueprint/text/examplesOf";
import { lineageOf } from "../../../platform/blueprint/answers/lineageOf";
import { noAnswerOf } from "../../../platform/blueprint/answers/noAnswerOf";
import { withoutWires } from "../../../platform/blueprint/edits/withoutWires";
import { withTitle } from "../../../platform/blueprint/edits/withTitle";
import { withWire } from "../../../platform/blueprint/edits/withWire";
import { workedOutBy } from "../../../platform/blueprint/answers/workedOutBy";
import { el } from "../../../platform/browser/el";
import { keyboardKept } from "../../../platform/browser/keyboardKept";
import { titled } from "../../../platform/browser/titled";
import type { Bench, BenchSetting } from "../../../platform/plugin/Bench";
import { BoardView } from "../../../platform/workbench/browser/BoardView";
import { FocusMode } from "../../../platform/workbench/browser/FocusMode";
import { morphInto } from "../../../platform/workbench/browser/morphInto";
import { openExamples } from "../../../platform/workbench/browser/openExamples";
import { openHelp } from "../../../platform/workbench/browser/openHelp";
import { openNew } from "../../../platform/workbench/browser/openNew";
import { openKindMenu } from "../../../platform/workbench/browser/openKindMenu";
import { openTextPanel } from "../../../platform/workbench/browser/openTextPanel";
import { seenRoomOf } from "../../../platform/workbench/browser/seenRoomOf";
import { keyCommandOf } from "../../../platform/workbench/keyCommandOf";
import { menuPlacement } from "../../../platform/workbench/canvas/menuPlacement";
import { OpenBlueprint, type Put } from "../../../platform/workbench/OpenBlueprint";
import { PanelSlot } from "../../../platform/workbench/PanelSlot";
import { passedOnOf } from "../../../platform/workbench/passedOnOf";
import { joinsOf } from "../joinsOf";
import { lcarsWords } from "../lcarsWords";
import { questionOf } from "../questionOf";
import { rowAt } from "../rowAt";
import { SCHEMATIC } from "../SCHEMATIC";
import { schematicMarkup } from "../schematicMarkup";
import { sourcesOf } from "../sourcesOf";
import { standingOf } from "../standingOf";
import { withRow } from "../withRow";
import { openChoice } from "./openChoice";
import { QueryView } from "./QueryView";

/** How to begin, said in three lines of a phone at most, where the line is held at the top of the work: carrying a module to another row is in the help. */
const HINT = "Press a module to ask what it takes and gives. Drag the port at its end onto another module to feed it.";
/** A conduit asked for at a pad: a finger has no Escape, and lets it go as it asked for it. */
const MOVED = "Moved: everything else stays where it stood. Tidy hands the layout back to the display.";
/** What is said of a module put past the last row, or before the first, where it stood alone: a row nothing stands on is closed, so it stands where it stood, and nothing has moved. */
const ALONE = {
  below: "Already alone on the last row: there is no row below it to put it on.",
  above: "Already alone on the first row: there is no row above it to put it on.",
};
/** How far a hand moves before what it pressed is being dragged: nearer, it was a press. */
const SLACK = 4;
/** How near an end of the schematic a hand running a conduit moves it along, and by how much each time it moves there. */
const EDGE = 28;
const CREEP = 14;
const two = (count: number) => String(count).padStart(2, "0");
/** Some names said as a person says them: one, two and three. */
const and = (names: readonly string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? ""));
/** No module put anywhere by hand: the layout is all the display's. */
const NOWHERE: ReadonlyMap<string, number> = new Map();
/** The panels opened over the display from its pads, one at a time, each by a pad of its own, which says whether it is open. */
const PANELS = ["examples", "new", "text", "help"] as const;
type PanelKind = (typeof PANELS)[number];
/**
 * What pressing does, said where the pads are: a pad, or what a hand does,
 * then what it does. First how a blueprint is read and changed, which is what
 * a reader comes for — a dial turned, how a picture is worked out, a module
 * pressed and what comes after it, Undo, New — then the rest of what a hand
 * does, and no key, which are said apart, last, as the canvas says its own.
 */
const HELP: readonly (readonly [string, string])[] = [
  [
    "Turn a dial on the board",
    "and the pictures are drawn again with the value chosen. Under the dials is what the last thing done did, until the next: each figure it changed, as it is now and as it was, then the pictures drawn again. A light marks each module and each picture whose answer it changed, and a figure it changed says under it what it was. ↶ Undo there takes it back, and Redo, there in its place, does it again.",
  ],
  ["How is this worked out?", "under a picture of the board chooses the module that works it out, and lights the conduits the picture stands on, while the rest stand back, for as long as that module is the one chosen."],
  ["Press a module", "to ask what it does, what it takes and what it gives: its inputs are written there, and a table is chosen from a list of what could feed it, which says what does."],
  ["Next", "offers what could come after the module chosen: a press puts it in after it, fed and written. A step that changes nothing yet, keeping every row until a value is chosen on it, goes into the flow: whatever read the module reads it, and the answers after it move together when the value is chosen. One that would change an answer at once, or makes something else of what it is given, a picture, a statistic, is fed beside it. While the data it is read off is on its way, it says whose."],
  ["Add", "adds a module of any kind, put in after the one chosen as Next puts it, where it takes what that one gives, unless that is a picture or a dial; Remove takes the one chosen out, and joins again the flow it stood in: whatever read it reads what fed it, and a dial that turned nothing else goes with it; Undo brings it back."],
  ["Undo", "takes back the last thing done, which it names, pointed at, and the line says once it has. All that was typed into a field at once is one thing, taken back whole; in a box of several lines, each line typed is one, and each paste. Redo does it again."],
  ["New", "on the whole window, begins a blueprint of your own: choose where its data comes from, and it opens with a picture of it on the board. This browser keeps it, and Examples lists it among yours, to rename or throw away."],
  ["Reset", "goes back to the blueprint as the page wrote it. Beside it is whose the one open is: the page's own; from a link, as a link carried it, until you change it; or yours, which this browser keeps and ● marks among the Examples."],
  ["The line at the top", "says what was just done, or what to do next. Pressed where it is cut short, it shows the whole of it."],
  ["Feed", "beside an output runs a conduit from it pad by pad: the module pressed next is fed: by the input whose line you pressed, where it can take it, or else by the one you say where more than one could; Feed pressed again, or the module it runs from, lets it go, and so does Undo. A step it feeds that gives on what it is fed, which nothing reads yet, runs it on: the module pressed after it is fed by the step. Cut, beside an input, takes its conduit out."],
  ["Drag the port at a module's end", "onto the module it should feed: the display finds the input that takes it, and asks where several could. Let go where nothing stands, it offers what could take it."],
  ["Drag the port a conduit arrives at", "to lift it: onto another module, or off into nothing, which takes it out."],
  ["Drag a module", "up or down its column to stand it on another row. Its column is the flow's to say. Tidy hands the layout back to the display."],
  ["Dial", "beside a value puts it on the board; a dial is turned there, or where it is chosen."],
  ["Words of your own", "go under a picture in its caption, written where its module is asked, and in a note, added by Add: type note. Both are said on the board as you write them, a note among the pictures, where the blueprint has it: right after the picture chosen as you add it, if one is, and the keyboard in its box; its module shows the first of its words."],
  ["A module ringed in dashes", "changes no answer: what it gives goes to no picture on the board, so nothing done to it changes one until a conduit takes it on the way to one."],
  ["What moves along a conduit", "is what flows; the brighter pulse is what ran again, which is only what follows the dial that was turned. Flow puts the stream to rest."],
  ["Full display", "gives it the whole window; ← Back to the page, or the browser's Back, gives the page back, where you were. ⤢ there hides the browser's own frame too, where it can."],
  ["Text", "is the blueprint as it is written, for whatever the pads do not reach, opened at the line of the module chosen: what is typed there is kept, not applied, when it is put away, until Apply writes it or Throw away lets it go. Apply writes nothing while a line cannot be read, and says which; it leaves every module on the row it stood on, and finds a place for what is new. The workbench is a flag away: flags lcars off."],
];
/** The keys, said apart and last, under their name: a reader who came to read a picture and turn a dial needs none of them first. */
const KEYS: readonly (readonly [string, string])[] = [
  ["Delete, or Backspace,", "takes the module chosen out, as Remove does: whatever read it reads what fed it, and a dial that turned nothing else goes with it."],
  ["Ctrl+Z", "undoes, as Undo does, in a field too: all that was typed into the field at once, or, in a box of several lines, the line being typed, or a paste. Ctrl+Shift+Z, or Ctrl+Y, redoes; on a Mac, ⌘ does what Ctrl does."],
  ["Alt and ↓, or ↑,", "puts the module chosen a row down, or up, as dragging it does."],
  ["Escape", "lets go of one thing at a time: a menu, a question or a panel, then a conduit being run or a module carried, then the keyboard in a field of the module asked, then the module chosen, then the browser's full screen ⤢ took, and last the whole window. A browser that keeps Escape to itself gives its full screen back first."],
];

/** A wire of the blueprint open, and one end of one, called so without this display having to know the blueprint's own files. */
type Wired = OpenBlueprint["now"]["wires"][number];
type End = { readonly node: string; readonly pin?: string };

/** A conduit being run by hand. */
interface Running {
  /** The module it leaves, the output of it where that is said, and the port the hand took. */
  readonly from: End & { readonly port: string };
  /** The conduit lifted off the input it fed: it goes where this one goes, or away. */
  readonly lifted: Wired | null;
  /** Held by a hand that drags it. If not, it was asked for at a pad, and the module pressed next ends it. */
  readonly held: boolean;
  /** Asked for at a pad, the blueprint it was asked for in: the press it waits for is a press on that one. */
  readonly asked?: object;
  /** What the line says while it waits for that press, where the press before it said more: run on from a step, what was just done. */
  readonly said?: string;
  /** Where the hand is, in the schematic's own pixels, and what it is over there. */
  at?: { readonly x: number; readonly y: number };
  over?: End | null;
}

/**
 * A blueprint as a starship's display would show it, and work it. The same
 * program, the same nodes and the same data as the workbench; another idea
 * of what hands do. The display lays the modules out itself, on a grid, and
 * a blueprint is worked on by pressing — a module, to ask what it takes and
 * gives; a pad, to add what could come next, to take it away again, to go
 * back. Every figure on a pad is a real one, and what flows is seen to: a
 * stream along every conduit, and a pulse out of whatever ran again, which
 * is only what follows the dial that was turned.
 *
 * A conduit is run by hand: the port at a module's end is dragged onto the
 * module it should feed, and the display works out which input takes it —
 * asking, where several could. Lifted off the input it feeds, it is let go
 * on another module, or nowhere, which takes it out. Pad by pad it is the
 * same: Feed beside an output, then the module pressed.
 *
 * A module is moved by hand too, as far as the grid lets it: up and down
 * its column, onto another row, where it changes places with what stood
 * there. Its column is the flow's to say. From then on everything stays
 * where it stood, and the display only finds a place for what is new, until
 * Tidy hands the layout back; and so once the text is applied.
 *
 * A trial, and a small one on purpose. Where modules were put is kept for
 * undoing, but not with the reader's version, nor in a link: the text of a
 * blueprint says nothing of it. That text is a pad away, for whatever the
 * pads do not reach, and the workbench a flag away.
 */
export class LcarsConsole implements Bench {
  readonly element: HTMLElement;
  /** The blueprint open here: its history, its runs, the reader's own version of it. This display only draws it, and hands it what pads do. */
  private readonly work: OpenBlueprint;
  private chosen: string | null = null;
  /** The list a module added on its own is to be told what it reads in, to be brought into view again once that module has run: what it says then, above the list, moves the list down. */
  private reveal: { readonly node: string; readonly pin: string } | null = null;
  /** The picture of the board asked how it is worked out, the module that works it out, chosen, and what was said of it: the conduits the picture stands on are lit for as long as that module is the one chosen, and said to be no longer. */
  private traced: { readonly picture: string; readonly by: string; readonly said: string } | null = null;
  private pointed: string | null = null;
  /** The conduit a hand is running, while one is. */
  private running: Running | null = null;
  /**
   * The module a conduit was just run into, or a step put in as, what was
   * said of it, and the run it was said after: what could come after it is
   * said once a run has read it, as Next under it says it, while the line
   * still says what was done and it is the module asked. Said at once, it
   * was said of a module nothing had run on yet: offered in turn, of a join
   * that still read nothing on its other side.
   */
  private then: { readonly node: string; readonly said: string; readonly ran: object } | null = null;
  /** How a hand that pressed a port is no longer listened to. */
  private letGo: (() => void) | null = null;
  /** A drag ended a moment ago: the press a browser sends where it ends is not one. */
  private swallow = false;
  /** The rows a hand put the modules on, for every state of the blueprint it has been drawn in: so that undoing goes back to where they stood, too. */
  private readonly stood = new WeakMap<object, ReadonlyMap<string, number>>();
  /** Where they stood in the state drawn last: a state not drawn yet starts from it. */
  private last = NOWHERE;
  /** The module a hand is moving: how far down the schematic the hand has it, the rows letting go would leave, and whether that is anything new. */
  private moving: { readonly node: string; readonly top: number; readonly rows: ReadonlyMap<string, number>; readonly changed: boolean } | null = null;
  /** Whether what flows is to be seen flowing, which its pad says, and whether the display is where it can be seen at all. */
  private flowing = true;
  private onScreen = true;
  private readonly watched: IntersectionObserver | undefined;
  private readonly title = el("p", { class: "lc-title" });
  private readonly count = el("span", { class: "lc-count" });
  private readonly about = el("p", { class: "lc-about" });
  private readonly lights = el("span", { class: "lc-lights", "aria-hidden": "true" });
  private readonly schematic = el("div", { class: "lc-schematic", tabindex: 0, role: "group", "aria-label": "The schematic: the blueprint's modules and conduits" });
  private readonly counted = el("span", { class: "lc-deck-said" });
  /** The block the pads end in, which carries how many modules and conduits there are. */
  private readonly fill = el("span", { class: "lc-fill", "aria-hidden": "true" });
  private readonly body: HTMLElement;
  private readonly status = el("p", { class: "lc-status", "aria-live": "polite" });
  private readonly query: QueryView;
  private readonly board: BoardView;
  private readonly keys: Record<PanelKind | "add" | "undo" | "redo" | "reset" | "tidy" | "flow" | "full" | "back" | "browserFull", HTMLButtonElement>;
  /** ◀ and ▶, which leaf through the blueprints while there is more than one. */
  private readonly flips: readonly HTMLButtonElement[];
  /** Under Reset, whose the blueprint open is: the page's own, or yours, which Reset takes back to the page's. */
  private readonly whose = el("span", { class: "lc-whose" });
  /** The display given the whole window, and given back. */
  private readonly focus: FocusMode;
  /**
   * What stands open over the display, if anything does, one thing at a
   * time: a panel, from its pad — the page's examples, a new blueprint's
   * sources, the text, the help — the menu of kinds, or a question. Each
   * stands over the decks and dims the rest: one opened under another was
   * out of sight, and held the keyboard there.
   */
  private readonly panels = new PanelSlot();

  constructor(private readonly setting: BenchSetting) {
    // Kept without where the nodes stand: this display never placed them, and the workbench tidies what does not say. What it keeps
    // beside each state is what it draws of where a hand put its modules, which makes a module carried to another row a step of its
    // own, for Undo, and one put where it is drawn as it was none.
    // What it says of what was done is said in the display's words, modules and conduits, as its help says them.
    this.work = new OpenBlueprint(setting, () => this.render(), { positions: false, beside: (state) => standingOf(state, this.layoutOf(state)) }, lcarsWords, (picture) => this.pictured(picture));

    this.query = new QueryView(setting.kit, {
      write: (node, pin, value, done) => this.work.write(node, pin, value, done),
      promote: (node, pin) => this.promote(node, pin),
      go: (node) => this.choose(node),
      follow: (node, label) => this.follow(node, label),
      remove: (node) => this.remove(node),
      feed: (node, pin) => this.feed(node, pin),
      cut: (node, pin) => this.cut(node, pin),
      readFrom: (node, pin, from) => this.readFrom({ from, to: { node, pin } }),
    });
    this.board = new BoardView({
      turn: (node, value, done) => this.work.write(node, "value", value, done),
      // How a picture is worked out, or what holds it back, asked of the board: counted, as the display choosing a module for itself is not.
      find: (node) => {
        this.setting.told?.("traced");
        this.choose(node);
      },
      trace: (picture) => {
        this.setting.told?.("traced");
        this.trace(picture);
      },
      point: (node) => this.point(node),
      // What pressing it would choose: the module that works the picture out, which pointing at the picture does not light.
      pointHow: (picture) => this.point(workedOutBy(this.work.now, this.setting.kit, picture) ?? picture),
      rename: (node, title) => this.work.edit(withTitle(this.work.now, node, title)),
      undo: () => this.work.undo(),
      redo: () => this.work.redo(),
    });

    const key = (name: string, label: string, title: string, act: () => void) => {
      const made = el("button", { type: "button", class: `lc-key lc-key-${name}`, title, "aria-label": title }, el("span", { class: "lc-key-code", "aria-hidden": "true" }), label);
      made.addEventListener("click", act);
      return made;
    };
    this.keys = {
      examples: key("examples", "Examples", "Open another blueprint here: one of the page's examples, or one of your own", () => this.toggleExamples()),
      new: key("new", "New", "New: begin a blueprint of your own, from where its data comes from", () => this.toggleNew()),
      text: key("text", "Text", "The blueprint as text, to read, copy or write", () => this.toggleText()),
      help: key("help", "Help", "Help: how this display is worked", () => this.toggleHelp()),
      add: key("add", "Add", "Add a module: a source, a step, a picture, a note", () => this.add()),
      undo: key("undo", "Undo", "Undo (Ctrl+Z)", () => this.work.undo()),
      redo: key("redo", "Redo", "Redo (Ctrl+Shift+Z)", () => this.work.redo()),
      reset: key("reset", "Reset", "Reset the blueprint to what the page wrote", () => this.work.reset()),
      tidy: key("tidy", "Tidy", "Tidy: hand the layout back to the display, every module where it would stand of itself", () => this.arrange(NOWHERE, "Tidied: the layout is the display's again.", undefined, "Tidy")),
      flow: key("flow", "Flow", "The flow along the conduits, seen flowing: pressed, it rests", () => this.toggleFlow()),
      full: key("full", "Full display", "Full display: give the display the whole window (Esc gives the page back)", () => this.focus.enter(this.keys.full)),
      back: key("back", "← Back to the page", "Back to the page (Esc)", () => this.focus.leave()),
      browserFull: key("browser-full", "⤢ Whole screen", "Whole screen: hide the browser's own frame too", () => this.focus.toggleBrowserFull()),
    };
    for (const kind of [...PANELS, "add"] as const) this.keys[kind].setAttribute("aria-expanded", "false");
    // Add opens the menu of kinds, a dialog, which leaves a press on it to it, as a panel leaves one on its own pad.
    this.keys.add.setAttribute("aria-haspopup", "dialog");
    const flip = (name: string, label: string, title: string, by: number) => {
      const made = el("button", { type: "button", class: `lc-flip lc-flip-${name}`, title, "aria-label": title }, label);
      made.addEventListener("click", () => this.flip(by));
      return made;
    };
    this.flips = [flip("back", "◀", "The blueprint before this one", -1), flip("on", "▶", "The next blueprint", 1)];
    const rail = (...parts: string[]) => el("span", { class: "lc-rail", "aria-hidden": "true" }, ...parts.map((part) => el("i", { class: part })));
    const side = el(
      "div",
      { class: "lc-side", role: "toolbar", "aria-label": "Blueprint" },
      this.keys.back,
      this.keys.examples,
      this.keys.new,
      this.keys.add,
      this.keys.undo,
      this.keys.redo,
      this.keys.reset,
      this.whose,
      this.keys.tidy,
      this.keys.text,
      key("link", "Link", "Copy a link to the blueprint as it is now", () => void this.share()),
      this.keys.help,
      this.keys.flow,
      this.keys.browserFull,
      this.keys.full,
      this.fill,
    );
    // The line stands at the top of the work, the schematic and the module asked, where a hand works and is to read what to do next: at the display's foot, under the board, it was a screen and more below a finger on a phone.
    this.body = el(
      "div",
      { class: "lc-body" },
      el(
        "div",
        { class: "lc-work" },
        this.status,
        el("section", { class: "lc-deck lc-flow", "aria-label": "The blueprint, as a schematic" }, el("p", { class: "lc-deck-head" }, el("span", { class: "lc-deck-name" }, "Schematic"), this.counted), this.schematic),
        this.query.element,
      ),
      el("section", { class: "lc-deck lc-readings", "aria-label": "The board: dials and pictures" }, el("p", { class: "lc-deck-head" }, el("span", { class: "lc-deck-name" }, "Board")), this.board.element),
    );
    // Marked a bench, so the site's prompt, which takes a letter typed anywhere, leaves the keys pressed here to it.
    this.element = el(
      "div",
      { class: "lcars", "data-bench": "lcars" },
      el(
        "div",
        { class: "lc-top" },
        el("div", { class: "lc-top-side", "aria-hidden": "true" }, el("span", {}, "LCARS")),
        el("div", { class: "lc-top-body" }, el("div", { class: "lc-headline" }, this.title, el("p", { class: "lc-sub" }, this.flips[0]!, this.count, this.flips[1]!)), this.about),
        el("span", { class: "lc-elbow", "aria-hidden": "true" }),
        el("div", { class: "lc-bar" }, rail("a wide", "b", "c thin"), this.lights, rail("d", "a")),
      ),
      el("div", { class: "lc-main" }, el("span", { class: "lc-elbow", "aria-hidden": "true" }), el("div", { class: "lc-bar" }, rail("c wide", "a", "d thin", "b", "c")), side, this.body),
    );

    // The stylesheet draws a module at the sizes a conduit is run to: it is told them, so the two cannot drift apart.
    for (const [name, size] of Object.entries(SCHEMATIC)) this.element.style.setProperty(`--lc-${name}`, `${size}px`);
    this.focus = new FocusMode(this.element, {
      title: () => this.work.example.title,
      dismiss: () => this.dismiss(),
      home: () => this.schematic,
      wake: () => this.wake(),
      changed: () => this.focusChanged(),
      entered: () => this.setting.told?.("full"),
    });
    this.focusChanged();

    // Whatever moves on a page moves only where it is seen: off the screen, the flow rests where it was.
    this.watched =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver((entries) => {
            for (const entry of entries) this.onScreen = entry.isIntersecting;
            this.showFlow();
          })
        : undefined;
    this.watched?.observe(this.element);
    this.showFlow();

    this.listen();
    if (this.work.still) this.board.showStill(this.work.still);
    this.tellAbout();
    this.render();
  }

  /** One of the page's examples, open here: as the reader left it, if they did, and Reset going back to it. */
  open(example: Example): void {
    if (example === this.work.example) return;
    this.forgetHand();
    // Where the modules of one blueprint were put is nothing to another.
    this.last = NOWHERE;
    this.work.open(example);
    this.tellAbout();
    this.focus.relabel();
  }

  /**
   * The last thing opened or taken on the display let go of, one at a time,
   * in the order every bench keeps: the menu, or a question; a panel; a
   * conduit being run, or a module carried; the keyboard in a field of the
   * module asked, given back to the schematic above it; the module chosen.
   * Says whether there was anything: with nothing left, Escape gives the
   * page back.
   */
  dismiss(): boolean {
    if (this.panels.close()) return true;
    if (this.running) {
      this.endRun();
      return true;
    }
    if (this.moving) {
      this.letGo?.();
      this.moving = null;
      this.render();
      return true;
    }
    const inner = document.activeElement?.closest("input, select, textarea, [contenteditable]");
    if (inner && this.element.contains(inner)) {
      if (this.query.element.contains(inner)) {
        this.schematic.focus({ preventScroll: true });
        return true;
      }
      // A dial on the board keeps the keyboard: the schematic may be a screen away from it, where a keyboard is lost. In the page there is nothing more to let go of; on the whole window, the module chosen, and then the window.
      if (!this.focus.open) return false;
    }
    if (this.chosen !== null) {
      this.choose(null);
      return true;
    }
    return false;
  }

  /** A blueprint written by someone else — an agent — shown as an edit, so that Undo and Reset still work. */
  ask(text: string): void {
    this.forgetHand();
    this.work.ask(text);
    this.say();
  }

  /**
   * Whatever a hand held in the blueprint open, let go of before another
   * takes its place: a conduit being run, or asked for at a pad; a module
   * chosen, carried or pointed at; the menu, a question, a panel open over
   * the display. None of it means anything in the next: a conduit asked for
   * in one fed whatever module was pressed next in the other.
   */
  private forgetHand(): void {
    this.letGo?.();
    // A panel put away with the keyboard in it would leave the keyboard nowhere.
    if (this.element.querySelector(".wb-examples, .wb-text, .lc-help")?.contains(document.activeElement)) this.schematic.focus({ preventScroll: true });
    this.panels.close();
    this.running = null;
    this.moving = null;
    this.pointed = null;
    this.chosen = null;
    this.reveal = null;
    this.swallow = false;
  }

  /**
   * The whole window given back, what was opened there to work is put away:
   * the menu, or a question, and the help and the examples, which would stand
   * over the page; a conduit being run, or a module carried, is let go of.
   * The module chosen stays, and so does the text, with whatever was typed in
   * it.
   */
  private putAway(): void {
    if (this.panels.kind !== "text") this.panels.close();
    if (!this.running && !this.moving) return;
    this.letGo?.();
    this.running = null;
    this.moving = null;
    this.render();
  }

  wake(): void {
    this.work.wake();
  }

  /** The display lays itself out: there is nothing to measure once it is on the page. */
  placed(): void {}

  stop(): void {
    this.work.stop();
    this.watched?.disconnect();
    this.forgetHand();
    this.focus.stop();
  }

  // ---- drawing

  /** What the example open is called, what it is about, and which of the blueprints it is: the page's, then the reader's own. */
  private tellAbout(): void {
    const { title, about } = this.work.example;
    const { examples } = this.work;
    const at = examples.indexOf(this.work.example);
    this.title.textContent = title || "Blueprint";
    this.about.textContent = about;
    this.about.title = about;
    this.about.hidden = !about;
    this.count.textContent = examples.length > 1 && at >= 0 ? `Blueprint ${at + 1} of ${examples.length}` : "Blueprint";
    const code = this.keys.examples.querySelector(".lc-key-code");
    if (code) code.textContent = at >= 0 ? `${two(at + 1)}-${two(examples.length)}` : "";
  }

  private render(): void {
    // What is drawn again may take away, hide or switch off what the keyboard is on: a module gone, the pads of a module no longer chosen, Undo.
    const keyboard = this.element.contains(document.activeElement);
    const { work } = this;
    // A conduit asked for at a pad waits for a press on the blueprint it was asked for in. Changed by anything else — Undo, Redo,
    // Reset, a dial turned, a value written — it is let go, as the canvas lets go of a dot held at a press off it, or at Ctrl+Z:
    // it went on waiting through Undo, the line saying it fed a step Undo had taken away, and the press after fed the module
    // pressed, or was refused for one no longer there.
    if (this.running?.asked !== undefined && this.running.asked !== work.now) this.running = null;
    // A module taken away, by Undo or by an agent's blueprint, is no longer the one chosen.
    if (this.chosen !== null && !work.now.nodes.some((node) => node.id === this.chosen)) this.chosen = null;
    this.drawSchematic();
    this.showQuery();
    if (this.reveal && work.evaluation.has(this.reveal.node)) this.revealList();
    if (work.ran || !work.still) this.board.show(work.dials(), work.cards(), this.traced?.picture, work.report);
    this.keys.undo.disabled = !work.canUndo;
    this.keys.redo.disabled = !work.canRedo;
    this.keys.reset.disabled = !work.canReset;
    // Offered while there is another blueprint to open: the page's, or one the reader began.
    const several = work.examples.length > 1;
    this.keys.examples.hidden = !several;
    for (const flip of this.flips) flip.hidden = !several;
    titled(this.keys.undo, work.undoing ? `Undo: ${work.undoing} (Ctrl+Z)` : "Undo (Ctrl+Z)");
    titled(this.keys.redo, work.redoing ? `Redo: ${work.redoing} (Ctrl+Shift+Z)` : "Redo (Ctrl+Shift+Z)");
    const whose = work.whose;
    // Told apart by what each means, which no two share: the reader's version of one the page wrote and one they began are both theirs.
    if (this.whose.title !== whose.about) {
      this.whose.dataset["whose"] = whose.is;
      this.whose.textContent = whose.said;
      this.whose.title = whose.about;
    }
    // Tidy is offered while it would move something: modules put by hand where the display would have put them are tidy.
    this.keys.tidy.disabled = standingOf(work.now, this.put()) === standingOf(work.now, NOWHERE);
    this.say();
    if (keyboard) keyboardKept(this.element, this.schematic);
  }

  /** The schematic, drawn again in place: a module that is still there is the same element, so a pulse along it is not cut short. */
  private drawSchematic(): void {
    const { now: blueprint, evaluation, runs } = this.work;
    // A dial says what it is set to as the board does: a station by its name, not its code.
    const set = new Map(this.work.dials().map((dial) => [dial.node, dial.said]));
    const joining = this.joining();
    const { moving } = this;
    morphInto(
      this.schematic,
      schematicMarkup({ blueprint, kit: this.setting.kit, evaluation, chosen: this.chosen, pointed: this.pointed, lineage: this.tracing(), runs, changed: this.work.report?.changed, set, read: this.setting.files.read, put: moving?.rows ?? this.put(), ...(joining && { joining }), ...(moving && { moving }) }),
    );
    this.schematic.classList.toggle("blank", blueprint.nodes.length === 0);
    this.counted.textContent = `${blueprint.nodes.length} ${blueprint.nodes.length === 1 ? "module" : "modules"} · ${blueprint.wires.length} ${blueprint.wires.length === 1 ? "conduit" : "conduits"}`;
    this.fill.textContent = `${two(blueprint.nodes.length)}-${two(blueprint.wires.length)}`;
    // A light for each module, lit as it answers: the whole blueprint's state, at a glance.
    this.lights.replaceChildren(...blueprint.nodes.map((node) => el("i", { class: evaluation.get(node.id)?.state ?? "idle" })));
  }

  /** The module chosen, asked: how each input of it is written, or where it comes from, and what could come after it. */
  private showQuery(): void {
    const { kit } = this.setting;
    const blueprint = this.work.now;
    const node = blueprint.nodes.find((each) => each.id === this.chosen);
    if (!node) return this.query.show(null);
    const dial = this.work.dials().find((each) => each.node === node.id);
    const from = new Map(
      blueprint.wires.flatMap((wire) => {
        const source = blueprint.nodes.find((each) => each.id === wire.from.node);
        const sourceKind = source && kit.kinds.get(source.kind);
        if (wire.to.node !== node.id || !source) return [];
        const output = sourceKind?.outputs.find((pin) => pin.name === wire.from.pin);
        const named = source.title ?? sourceKind?.title ?? source.kind;
        return [[wire.to.pin, { node: source.id, pin: wire.from.pin, said: (sourceKind?.outputs.length ?? 0) > 1 && output ? `${named} · ${output.label}` : named }] as const];
      }),
    );
    const result = this.work.evaluation.get(node.id);
    const holder = result?.state === "blocked" ? blueprint.nodes.find((each) => each.id === result.by) : undefined;
    const next = this.work.nextFor(node.id);
    const coming = next.length === 0 ? this.work.nextComing(node.id) : undefined;
    this.query.show({
      node,
      result,
      from,
      // A dial is turned the way the input it is wired into is written.
      editors: dial ? new Map([["value", dial.editor]]) : this.work.editorsOf(node),
      sources: (pin) => sourcesOf(blueprint, kit, { node: node.id, pin }),
      next,
      // Nothing to read what could come next off until the data it waits for has come: said where its pads will stand.
      ...(coming !== undefined && { coming: this.work.phrases.next.coming(this.titleOf(coming)) }),
      ...(dial && { said: `on the board: ${dial.said}` }),
      ...(holder && { holder: holder.title ?? kit.kinds.get(holder.kind)?.title ?? holder.kind }),
      noAnswer: noAnswerOf(blueprint, kit).has(node.id),
      ...(this.running && !this.running.held && this.running.from.node === node.id && { feeding: this.running.from.port }),
    });
  }

  /**
   * What the line says while a conduit asked for at Feed waits for the
   * module it should feed, as the hands at the display press, since a phone
   * has no Escape; run on from a step, after what was just done, naming it,
   * in fewer words: what a lit module is was said at Feed, and a phone's
   * three lines cut the way to let it go off the end.
   */
  private pressSaid(step?: string): string {
    const fingers = this.hands() === "fingers";
    const away = fingers ? "Feed again lets it go" : "Escape, or Feed again, lets it go";
    if (step !== undefined) return `${fingers ? "Tap" : "Press"} the lit module ${step} should feed; ${away}.`;
    return `${fingers ? "Tap" : "Press"} the module it should feed: those that can take it are lit. ${away}.`;
  }

  /** The hands at the display: fingers, where the pointer is as coarse as one, which have no Escape. */
  private hands(): "hand" | "fingers" {
    return this.element.ownerDocument.defaultView?.matchMedia?.("(pointer: coarse)").matches ? "fingers" : "hand";
  }

  /** The line at the top of the work: what was just done, what a conduit asked for at a pad waits for, or how to begin; whole where the pointer rests, or once it is pressed, where a phone's three lines cut it, until it says something else. */
  private say(words?: string): void {
    const said = words ?? (this.running && !this.running.held ? (this.running.said ?? this.pressSaid()) : this.doneSaid());
    if (said !== this.status.textContent) this.status.classList.remove("whole");
    this.status.textContent = said;
    this.status.title = said;
  }

  /** What was just done, as it was told; of a conduit run or a step put in, once a run has read the module, with what comes after it. */
  private doneSaid(): string {
    const { notice, evaluation } = this.work;
    const { then } = this;
    if (!notice) return HINT;
    if (then?.said !== notice || then.node !== this.chosen || then.ran === evaluation) return notice;
    const after = this.afterSaid(then.node);
    return after ? `${notice} ${after}` : notice;
  }

  /** What comes after a module, as Next under it says it, once it has run: offered there, offered once the data on its way has come; or, where it still reads nothing for an input, to choose where from, as the module asked says; or nothing. */
  private afterSaid(id: string): string {
    const title = this.titleOf(id);
    const result = this.work.evaluation.get(id);
    if (result?.state === "missing") return `Choose where ${title} reads its ${and(result.pins)} from in the ${result.pins.length === 1 ? "list" : "lists"} below.`;
    if (this.work.nextFor(id).length > 0) return `What could come after ${title} is offered in turn.`;
    const coming = this.work.nextComing(id);
    return coming === undefined ? "" : `What could come after ${title} is ${this.work.phrases.next.coming(this.titleOf(coming))}`;
  }

  /** Something done to a module told, what comes after it to be said once a run has read it. */
  private told(node: string, said: string): void {
    this.then = { node, said, ran: this.work.evaluation };
    this.work.tell(said);
  }

  // ---- what pressing does to the blueprint

  private choose(id: string | null): void {
    this.chosen = id;
    this.render();
    if (id !== null) this.inView(id);
  }

  /**
   * A module brought into view where it stands, the schematic and the page
   * moved no more than they have to. The stylesheet glides a module to where
   * it now stands, and measured on its way it is where it was: on a phone,
   * which shows a column of the schematic at a time, the schematic was moved
   * to the column a module fed had just left. So a stand-in, which nothing
   * glides, is put where it stands, and brought into view in its place.
   */
  private inView(id: string): void {
    const module = this.padOf(id);
    if (!module?.parentElement) return;
    const stand = el("i", { "aria-hidden": "true", style: `position: absolute; left: ${module.style.left}; top: ${module.style.top}; width: ${module.offsetWidth}px; height: ${module.offsetHeight}px; visibility: hidden` });
    module.parentElement.append(stand);
    stand.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    stand.remove();
  }

  /** Of the modules a conduit asked for at a pad could feed, the one standing nearest the module it is run from, brought into view: the line says to press one, and on a phone none was in view. */
  private nearestTaker(): void {
    const joining = this.joining();
    if (!joining) return;
    const { modules } = this.laid();
    const from = modules.find((module) => module.id === joining.from.node);
    if (!from) return;
    const far = (module: (typeof modules)[number]) => [Math.abs(module.column - from.column), Math.abs(module.row - from.row)] as const;
    const [nearest] = modules.filter((module) => joining.into.has(module.id)).sort((a, b) => far(a)[0] - far(b)[0] || far(a)[1] - far(b)[1]);
    if (nearest) this.inView(nearest.id);
  }

  /**
   * How a picture of the board is worked out, asked under it: the module
   * that works it out chosen and brought into view, and the conduits the
   * picture stands on lit, the display's way of lighting the part of the
   * flow a module chosen stands in, while the rest stand back — and said.
   */
  private trace(picture: string): void {
    const by = workedOutBy(this.work.now, this.setting.kit, picture);
    // Handed nothing to show: its own module, to be fed, with nothing to light.
    const at = by ?? picture;
    if (!this.work.now.nodes.some((node) => node.id === at)) return;
    const said = by === null ? `Nothing works out ${this.titleOf(picture)} yet: feed its module from another.` : `${this.titleOf(picture)} is ${by === picture ? "drawn by its own module" : `worked out by ${this.titleOf(by)}`}, lit with the conduits it stands on.`;
    this.traced = by === null ? null : { picture, by, said };
    this.chosen = at;
    this.work.tell(said);
    this.inView(at);
  }

  /**
   * What the picture asked how it is worked out stands on, while the module
   * that works it out is the one chosen and no conduit is being run. Once it
   * is not, the question is let go of, and what was said of it with it, if
   * the line still says it: choosing that module again by hand does not ask
   * it again.
   */
  private tracing(): ReadonlySet<string> | null {
    const { traced } = this;
    const lit = traced && traced.by === this.chosen && !this.running ? lineageOf(this.work.now, traced.picture) : null;
    if (!lit || lit.size === 0) {
      if (traced) this.work.stopSaying(traced.said);
      this.traced = null;
    }
    return this.traced && lit;
  }

  /** The module a dial or a picture of the board comes from, lit on the schematic while it is pointed at. */
  private point(id: string | null): void {
    if (id === this.pointed) return;
    this.pointed = id;
    this.drawSchematic();
  }

  /** A next step taken, written as offered: put in after the module it follows, and chosen — so what could come after it is offered in turn. Where it stands is the schematic's to say. */
  private follow(id: string, label: string): void {
    const offer = this.work.nextFor(id).find((each) => each.label === label);
    const put = offer && this.work.follow(id, offer);
    if (put) this.stepPut(put, id);
  }

  /** A module put in after another, chosen, and said by the title it stands under: into the chain, the modules that read it now; beside a chain it would have changed, that nothing reads it, and what reads what it follows as before; beside it, only that it was added. What comes after it is said once it has run. */
  private stepPut(put: Put, after: string): void {
    this.choose(put.added);
    const what = this.titleOf(put.added);
    const from = this.titleOf(after);
    const readers = put.readers.map((id) => this.titleOf(id));
    const asBefore = put.asBefore.map((id) => this.titleOf(id));
    this.told(
      put.added,
      readers.length > 0
        ? `${what}: put in after ${from}; ${and(readers)} now ${readers.length === 1 ? "reads" : "read"} it.`
        : asBefore.length > 0
          ? `${what}: added beside ${from}, fed from it; nothing reads it yet, and ${and(asBefore)} ${asBefore.length === 1 ? "reads" : "read"} ${from} as before.`
          : `${what}: added, fed from ${from}.`,
    );
  }

  /**
   * A module added on its own, chosen and said; and where it reads a table
   * nothing feeds yet, where that is chosen, the list, brought into view. On
   * a phone the list stood a screen below the schematic, under a line that
   * still said how to begin.
   */
  private addedAlone(id: string, what: string): void {
    this.choose(id);
    const { kit } = this.setting;
    const blueprint = this.work.now;
    const kind = this.kindOf(id);
    const fed = (pin: string) => blueprint.wires.some((wire) => wire.to.node === id && wire.to.pin === pin);
    // What it cannot run without that no hand writes, and nothing feeds: what its foot asks to be chosen.
    const unfed = (kind?.inputs ?? []).filter((pin) => kit.types.get(pin.type)?.writable !== true && pin.initial === undefined && pin.optional !== true && !fed(pin.name));
    const listed = unfed.filter((pin) => sourcesOf(blueprint, kit, { node: id, pin: pin.name }).length > 0);
    if (unfed.length === 0) return this.work.tell(`${what} added.`);
    if (listed.length === 0) return this.work.tell(`${what} added: no module here gives it ${kit.types.get(unfed[0]?.type ?? "")?.label ?? "what it reads"} yet.`);
    this.work.tell(`${what} added: choose where it reads its ${and(listed.map((pin) => pin.label || pin.name))} from in the ${listed.length === 1 ? "list" : "lists"} below.`);
    this.reveal = { node: id, pin: listed[0]?.name ?? "" };
    this.revealList();
  }

  /** The list a module added on its own reads from, brought into view while that module is the one asked; once it has run, for the last time. */
  private revealList(): void {
    const { reveal } = this;
    if (!reveal) return;
    if (reveal.node === this.chosen) this.query.element.querySelector(`.lc-take[data-pin="${reveal.pin}"] .lc-reads`)?.scrollIntoView?.({ block: "nearest" });
    if (reveal.node !== this.chosen || this.work.evaluation.has(reveal.node)) this.reveal = null;
  }

  /** An input put on the board: a dial wired into it, holding what the input holds now. */
  private promote(id: string, pin: string): void {
    if (this.work.promote(id, pin, { x: 0, y: 0 }) !== null) this.work.tell("On the board now, as a dial: turn it there.");
  }

  /**
   * A module taken out, and where it stood in the flow, the flow joined
   * again, as the canvas joins its chain: what read it reads what fed it,
   * which is said; where it stood in none, it goes with its conduits. A dial
   * that turned nothing else goes with it, and is said too.
   */
  private remove(id: string): void {
    // Named as the blueprint stood before: what goes is not there to be named once it has gone.
    const named = new Map(this.work.now.nodes.map((node) => [node.id, this.titleOf(node.id)]));
    const title = (each: string) => named.get(each) ?? each;
    const { joined, dials } = this.work.takeOut([id]);
    const back = `Undo brings ${dials.length > 0 ? "them" : "it"} back.`;
    if (joined.length === 0) return this.work.tell(`Taken out, with its conduits${dials.length > 0 ? `, and ${and(dials.map(title))}, which turned nothing else` : ""}. ${back}`);
    const reading = joined.map(({ from, readers }) => `${and(readers.map(title))} now ${readers.length === 1 ? "reads" : "read"} ${title(from)}`);
    this.work.tell(`${title(id)}: taken out; ${reading.join("; ")}${dials.length > 0 ? `; ${and(dials.map(title))}, which turned nothing else, went with it` : ""}. ${back}`);
  }

  /**
   * The menu of kinds, those on trial among them only while their flag is
   * on — and, for a conduit let go where nothing stands, only those it could
   * feed. The one chosen is added, fed by the conduit if there is one, or put
   * in after the module chosen, where something can come after it and it
   * takes something that module gives, as Next puts what it offers — a note,
   * which takes nothing, right after the module chosen, which it is about,
   * so that the board has it beside it; and chosen: where it stands is the
   * schematic's to say.
   */
  private offer(fed?: { readonly node: string; readonly pin: string; readonly type: string }, at?: { readonly x: number; readonly y: number }): void {
    const { kit } = this.setting;
    const about = fed ? null : this.chosen;
    const after = about !== null && this.work.followable(about) ? about : null;
    // Where too little of the decks is seen to open it in, they are brought into view first, as little as they must be.
    let where = this.menuAt(at, about);
    if (where.cramped && where.box.height > 0) {
      this.body.scrollIntoView?.({ block: "nearest", behavior: "instant" });
      where = this.menuAt(at, about);
    }
    // Said as the hands at it choose: under fingers the menu holds the keyboard, which a phone shows none of until its
    // search is tapped, and a phone has no Escape; a tap anywhere else closes it.
    const [narrow, away] = this.hands() === "fingers" ? ["tapping the search to narrow it", "a tap elsewhere"] : ["typing to narrow it", "Escape"];
    this.say(
      fed
        ? `Choose what it feeds, ${narrow}; ${away} lets the conduit go.`
        : after !== null
          ? `Choose what comes after ${this.titleOf(after)}, ${narrow}; ${away} closes the menu. It goes in after it, as Next puts what it offers.`
          : `Choose what to add, ${narrow}; ${away} closes the menu. What it needs is run to it once it is there.`,
    );
    // Asked for at Add, Add says it is open, and a press on it is its own, which puts the menu away, as a panel's pad does.
    const marked = fed ? undefined : (open: boolean) => this.keys.add.setAttribute("aria-expanded", String(open));
    this.panels.toggle(
      "menu",
      (closed) =>
        openKindMenu(
          this.body,
          { kinds: new Map([...kit.kinds].filter(([, kind]) => this.work.offers(kind))), types: kit.types },
          // In the decks' own pixels, which on the whole window scroll inside them.
          { left: where.left + this.body.scrollLeft, top: where.top + this.body.scrollTop, ...(where.box.height > 0 && { height: where.height }), side: where.side },
          fed && { type: fed.type, side: "output" },
          ({ kind, pin }) => {
            if (after !== null) {
              const put = this.work.putAfter(after, kind.name);
              if (put) return this.stepPut(put, after);
            }
            const note = kind.role === "note";
            this.addedAlone(this.work.add(kind.name, { x: 0, y: 0 }, fed && pin !== undefined ? { pin, from: { node: fed.node, pin: fed.pin } } : undefined, note && about !== null ? about : undefined), kind.title);
            // A note's words are all it is: the keyboard goes into its box, to write them at once, and the box into view, on a phone a screen below the schematic.
            if (note) this.query.element.querySelector<HTMLTextAreaElement>('.lc-take[data-pin="text"] textarea')?.focus();
          },
          () => {
            closed();
            this.say();
          },
          undefined,
          // In the display's own words: a module searched for, not a node.
          this.work.phrases,
          () => this.setting.told?.("search-none"),
        ),
      marked,
    );
  }

  /**
   * Where the menu of kinds opens, as the decks stand on the window: where
   * the reader is — where a conduit was let go, under the module chosen, or
   * a quarter of the way down what is seen of the decks, as the canvas puts
   * its own — inside what is seen of them, below the line held at their
   * top. It opened at the top of what was seen, over the line, which says
   * how to choose from it; on the whole window, at the decks' own top,
   * however far they were scrolled; and at the decks' own top before that,
   * where a phone ran it under the site's prompt.
   */
  private menuAt(at: { readonly x: number; readonly y: number } | undefined, about: string | null): ReturnType<typeof menuPlacement> & { readonly box: DOMRect } {
    const box = this.body.getBoundingClientRect();
    const seen = this.seenOfDecks();
    const pad = about === null ? undefined : this.padOf(about)?.getBoundingClientRect();
    const asked = at ? { left: at.x - box.left, top: at.y - box.top } : pad ? { left: pad.left - box.left, top: pad.bottom - box.top + 6 } : { left: 8, top: seen.top + (seen.bottom - seen.top) / 4 };
    return { ...menuPlacement(asked, box.width, seen), box };
  }

  /** What a reader sees of the decks, from their top down, as they stand on the window, below the line held at their top: what opens over them leaves it to be read. */
  private seenOfDecks(): { readonly top: number; readonly bottom: number } {
    const seen = seenRoomOf(this.body);
    const line = this.status.getBoundingClientRect().bottom - this.body.getBoundingClientRect().top;
    return { top: Math.min(Math.max(seen.top, line), seen.bottom), bottom: seen.bottom };
  }

  /** The pad a module stands as in the schematic. */
  private padOf(id: string): HTMLElement | undefined {
    return [...this.schematic.querySelectorAll<HTMLElement>("[data-node]")].find((module) => module.dataset["node"] === id);
  }

  /** The menu of kinds, or, open, put away. Its pad takes the keyboard first, for the menu to give it back there, as a panel gives it back to its own. */
  private add(): void {
    if (this.panels.kind === "menu") return void this.panels.close();
    this.keys.add.focus({ preventScroll: true });
    this.offer();
  }

  /** The menu of kinds, or a question, put away where one is open: a panel open stays. */
  private closeMenu(): void {
    if (this.panels.kind === "menu" || this.panels.kind === "which") this.panels.close();
  }

  // ---- a module moved by hand

  /** The rows a hand put the modules on, as the blueprint now is, remembered for this state of it. */
  private put(): ReadonlyMap<string, number> {
    const now = this.work.now;
    const known = this.layoutOf(now);
    this.stood.set(now, known);
    this.last = known;
    return known;
  }

  /** The rows a hand put the modules on in a state of the blueprint: what was said of it, or — for one not drawn before — where they stood in the last, unless it is the page's own again. */
  private layoutOf(state: object): ReadonlyMap<string, number> {
    return this.stood.get(state) ?? (state === this.work.original ? NOWHERE : this.last);
  }

  /** Where the modules stand and where the rows are, read off the schematic as it is drawn: a hand on it is on what it shows, and nothing else. */
  private laid() {
    const modules = [...this.schematic.querySelectorAll<HTMLElement>("[data-node]")].map((module) => ({
      id: module.dataset["node"] ?? "",
      column: Number(module.dataset["column"]),
      row: Number(module.dataset["row"]),
      y: Number.parseFloat(module.style.top) || 0,
    }));
    const said = this.schematic.querySelector<HTMLElement>(".lc-world")?.dataset["rows"] ?? "";
    const rows = said.split(" ").filter(Boolean).map((row) => ({ top: Number(row.split(":")[0]), height: Number(row.split(":")[1]) }));
    return { modules, rows };
  }

  /**
   * The modules put on other rows, as a step of its own: the blueprint is what it was, and Undo goes back to where they stood. Put where nothing is drawn otherwise, they make no step, and what is said is why.
   *
   * @param step the step in words, for Undo to name: what changed is where modules stand, which the blueprint does not say
   */
  private arrange(rows: ReadonlyMap<string, number>, words: string, still = words, step = ""): void {
    const before = this.work.now;
    const next = { ...before };
    this.stood.set(next, rows);
    this.work.edit(next, step);
    this.work.tell(this.work.now === before ? still : words);
  }

  /** A hand comes down on a module, away from its ports: carried up or down, it is put on another row. Its column is the flow's to say, so it does not leave it. */
  private carry(event: PointerEvent, node: string): void {
    const start = event.clientY;
    const base = this.laid();
    const from = base.modules.find((module) => module.id === node);
    if (!from) return;
    this.track(
      (move) => {
        if (!this.moving && Math.abs(move.clientY - start) < SLACK) return;
        if (!this.moving) this.closeMenu();
        const top = from.y + move.clientY - start;
        // Where the middle of its pad is says which row it is on: the rows as they were when it was taken, so that the answer does not shift as the rest makes room.
        const row = rowAt(base.rows, top + SCHEMATIC.pad / 2);
        this.moving = { node, top, rows: row === from.row ? this.put() : withRow(base.modules, node, row), changed: row !== from.row };
        this.drawSchematic();
        this.say("Let go to stand it on this row. A module keeps its column: the flow says which.");
      },
      (end) => {
        const { moving } = this;
        if (!moving) return false;
        this.moving = null;
        if (end.type === "pointercancel" || !moving.changed) this.render();
        else this.arrange(moving.rows, MOVED, (moving.rows.get(node) ?? from.row) > from.row ? ALONE.below : ALONE.above, `${this.titleOf(node)} put on another row`);
        return true;
      },
    );
  }

  /** The module chosen, put a row down or up. */
  private nudge(by: number): void {
    const laid = this.laid();
    const at = laid.modules.find((module) => module.id === this.chosen);
    if (at) this.arrange(withRow(laid.modules, at.id, at.row + by), MOVED, by > 0 ? ALONE.below : ALONE.above, `${this.titleOf(at.id)} put on another row`);
  }

  /** A hand that pressed is followed over the whole page until it lets go, or is called away. What ends it says whether anything was dragged: the press a browser then sends where the drag ended is not one. */
  private track(moved: (move: PointerEvent) => void, ended: (end: PointerEvent) => boolean): void {
    const page = this.element.ownerDocument;
    const over = (end: PointerEvent) => {
      this.letGo?.();
      if (!ended(end)) return;
      this.swallow = true;
      setTimeout(() => (this.swallow = false), 0);
    };
    page.addEventListener("pointermove", moved);
    page.addEventListener("pointerup", over);
    page.addEventListener("pointercancel", over);
    this.letGo = () => {
      page.removeEventListener("pointermove", moved);
      page.removeEventListener("pointerup", over);
      page.removeEventListener("pointercancel", over);
      this.letGo = null;
    };
  }

  // ---- a conduit run by hand

  private kindOf(id: string) {
    return this.setting.kit.kinds.get(this.work.now.nodes.find((node) => node.id === id)?.kind ?? "");
  }

  private titleOf(id: string): string {
    return this.work.now.nodes.find((node) => node.id === id)?.title ?? this.kindOf(id)?.title ?? id;
  }

  /** The blueprint a conduit being run is run in: the one open, without the conduit lifted to run it. */
  private under(running: Running) {
    return running.lifted ? withoutWires(this.work.now, running.lifted.to, "input") : this.work.now;
  }

  /** What the schematic is told of the conduit being run: where from, where the hand is, and every input that could take it. */
  private joining() {
    const { running } = this;
    if (!running) return null;
    const base = this.under(running);
    const into = new Map(
      base.nodes.flatMap((node) => {
        const pins = [...new Set(joinsOf(base, this.setting.kit, running.from, { node: node.id }, this.work.phrases).wires.map((wire) => wire.to.pin))];
        return pins.length > 0 ? [[node.id, pins] as const] : [];
      }),
    );
    return { from: { node: running.from.node, port: running.from.port }, into, ...(running.at && { at: running.at }), ...(running.over && { over: running.over }), ...(running.lifted && { lifted: running.lifted.to }) };
  }

  /**
   * The module something of the schematic is part of, and the input of it,
   * where it is one: a port, or a line written under the module, where that
   * input could take the conduit being run. A line that could not is the
   * module: a finger pressing a module lit as one that can take it lands at
   * its middle, on its lines, and the display refused it there and let the
   * conduit go.
   */
  private endAt(found: EventTarget | null): End | null {
    if (!(found instanceof Element) || !this.schematic.contains(found)) return null;
    const node = found.closest<HTMLElement>("[data-node]")?.dataset["node"];
    if (node === undefined) return null;
    const port = found.closest<HTMLElement>(".lc-ins .lc-tab")?.dataset["pin"];
    if (port !== undefined) return { node, pin: port };
    const row = found.closest<HTMLElement>(".lc-row")?.dataset["pin"];
    return row !== undefined && this.takes({ node, pin: row }) ? { node, pin: row } : { node };
  }

  /** Whether the conduit being run could feed this end of a module. */
  private takes(end: End): boolean {
    const { running } = this;
    return running !== null && joinsOf(this.under(running), this.setting.kit, running.from, end, this.work.phrases).wires.length > 0;
  }

  /** A hand comes down on the schematic: on a port out of a module, it may be about to run a conduit from it; on one into it, to lift the conduit there; anywhere else on a module, to carry it to another row. Nothing is begun until it has moved. */
  private pressed(event: PointerEvent): void {
    this.swallow = false;
    if (event.button !== 0 || this.running) return;
    const tab = (event.target as Element).closest<HTMLElement>(".lc-tab");
    const node = (event.target as Element).closest<HTMLElement>("[data-node]")?.dataset["node"];
    const pin = tab?.dataset["pin"];
    if (node === undefined) return;
    // A finger on a module moves the page under it, as it does anywhere else: only its ports are held.
    if (!tab || pin === undefined) return event.pointerType === "touch" ? undefined : this.carry(event, node);
    const into = tab.closest(".lc-ins") !== null;
    const lifted = into ? this.work.now.wires.find((wire) => wire.to.node === node && wire.to.pin === pin) : undefined;
    if (into && !lifted) return;
    // A port that carries the module's figure stands for all the module gives: which of it, where it gives several, is asked when the conduit is let go.
    const all = tab.classList.contains("lc-figure") && (this.kindOf(node)?.outputs.length ?? 0) > 1;
    const from = lifted ? { node: lifted.from.node, pin: lifted.from.pin, port: lifted.from.pin } : { node, port: pin, ...(!all && { pin }) };
    // A finger is held to what it first touched, unless it is let go of: what it is over has to be seen.
    try {
      tab.releasePointerCapture?.(event.pointerId);
    } catch {
      // It was not held.
    }
    const start = { x: event.clientX, y: event.clientY };
    this.track(
      (move) => {
        if (!this.running) {
          if (Math.hypot(move.clientX - start.x, move.clientY - start.y) < SLACK) return;
          this.closeMenu();
          this.running = { from, lifted: lifted ?? null, held: true };
        }
        this.runTo(move);
      },
      (end) => {
        if (!this.running?.held) return false;
        if (end.type === "pointercancel") this.endRun();
        else {
          this.runTo(end);
          this.drop(this.running.over ?? null, { x: end.clientX, y: end.clientY });
        }
        return true;
      },
    );
  }

  /** The conduit follows the hand: drawn out to it, what it is over lit, and what letting go there would do said. Near an end of the schematic, the schematic is moved along. */
  private runTo(event: PointerEvent): void {
    const { running } = this;
    if (!running) return;
    const page = this.element.ownerDocument;
    const box = this.schematic.getBoundingClientRect();
    if (box.width > 0 && event.clientX > box.right - EDGE) this.schematic.scrollLeft += CREEP;
    else if (box.width > 0 && event.clientX < box.left + EDGE) this.schematic.scrollLeft -= CREEP;
    const world = this.schematic.querySelector(".lc-world")?.getBoundingClientRect();
    running.at = { x: Math.round(event.clientX - (world?.left ?? 0)), y: Math.round(event.clientY - (world?.top ?? 0)) };
    // What the hand is over is asked of the page: the event may still be held to the port it began on.
    running.over = this.endAt(page.elementFromPoint?.(event.clientX, event.clientY) ?? event.target);
    this.drawSchematic();
    const { over } = running;
    if (!over) return this.say(running.lifted ? "Let go on a module to feed it instead, or where nothing stands to take the conduit out." : "Let go on a module that is lit to feed it, or where nothing stands for what could come next.");
    const joins = joinsOf(this.under(running), this.setting.kit, running.from, over, this.work.phrases);
    const title = this.titleOf(over.node);
    this.say(joins.plain ? `Let go to feed ${this.inputSaid(joins.plain)} of ${title}.` : joins.wires.length > 0 ? `Let go, and say which input of ${title} it feeds.` : `Not there: ${joins.refused}.`);
  }

  private inputSaid(wire: Pick<Wired, "to">): string {
    const pin = this.kindOf(wire.to.node)?.inputs.find((each) => each.name === wire.to.pin);
    return pin?.label || wire.to.pin;
  }

  /** A module's name, and which of what it gives where it gives several. */
  private outputSaid(wire: Wired): string {
    const outputs = this.kindOf(wire.from.node)?.outputs ?? [];
    const pin = outputs.find((each) => each.name === wire.from.pin);
    return outputs.length > 1 ? `${this.titleOf(wire.from.node)} (${pin?.label || wire.from.pin})` : this.titleOf(wire.from.node);
  }

  /** The conduit is let go: on a module, it feeds it, the display asking which input where several could take it; where nothing stands, one lifted is taken out, and one dragged out of a port asks what it should feed. */
  private drop(target: End | null, where: { readonly x: number; readonly y: number }): void {
    const { running } = this;
    if (!running) return;
    const base = this.under(running);
    this.running = null;
    // Asked for at a pad, the module it is run from pressed is a hand taking it back, as the canvas lets go of a dot held at a press on its own box: it was refused, a module that cannot feed itself.
    if (!running.held && target?.node === running.from.node) return this.render();
    if (!target && running.lifted) {
      this.work.edit(base, this.cutSaid(running.lifted));
      return this.work.tell("Conduit taken out. Undo brings it back.");
    }
    if (!target) {
      this.render();
      const out = this.kindOf(running.from.node)?.outputs.find((pin) => pin.name === running.from.port);
      if (running.held && out) this.offer({ node: running.from.node, pin: out.name, type: out.type }, where);
      return;
    }
    const joins = joinsOf(base, this.setting.kit, running.from, target, this.work.phrases);
    if (joins.plain) return this.join(base, joins.plain, running.lifted, !running.held);
    this.render();
    if (joins.wires.length === 0) return this.work.tell(`Not wired: ${joins.refused}.`);
    this.askWhich(base, joins.wires, running.lifted, where, !running.held);
  }

  /**
   * A conduit run: the module it feeds is chosen, so that what it takes and
   * gives now is said, and the line says what it does now. Run pad by pad
   * into a step that gives on what it is fed, which nothing reads yet, it
   * runs on from that step, as the canvas's two presses do, so that the
   * module pressed next is fed by it: Feed left the reader with nothing to
   * do next. One lifted and put back where it was changes nothing.
   */
  private join(base: OpenBlueprint["now"], wire: Wired, lifted: Wired | null, onward = false): void {
    const back = lifted !== null && lifted.from.node === wire.from.node && lifted.from.pin === wire.from.pin && lifted.to.node === wire.to.node && lifted.to.pin === wire.to.pin;
    if (back) return this.render();
    this.work.edit(withWire(base, wire), this.feedsSaid(wire));
    const next = onward ? passedOnOf(this.work.now, this.setting.kit, wire) : null;
    if (next) this.running = { from: { ...next, port: next.pin }, lifted: null, held: false, asked: this.work.now, said: `${this.nowFeeds(wire)}. ${this.pressSaid(this.titleOf(next.node))}` };
    this.choose(wire.to.node);
    if (next) this.nearestTaker();
    this.told(wire.to.node, this.fedSaid(wire));
  }

  /** A conduit run into the module asked, from what its input was chosen to read from in its list, in place of any that fed it: the module stays chosen, and the page and the keyboard where the hand is. */
  private readFrom(wire: Wired): void {
    this.work.edit(withWire(this.work.now, wire), this.feedsSaid(wire));
    this.told(wire.to.node, this.fedSaid(wire));
  }

  /** A conduit run, said with what the module it feeds does with it, where it draws on the board: what comes after one that gives on is said once it has run. */
  private fedSaid(wire: Wired): string {
    return this.kindOf(wire.to.node)?.role === "paint" ? `${this.nowFeeds(wire)}, which draws on the board.` : `${this.nowFeeds(wire)}.`;
  }

  private nowFeeds(wire: Wired): string {
    return `${this.outputSaid(wire)} now feeds ${this.intoSaid(wire)}`;
  }

  /** The module a conduit feeds, said with the input of it where another of its inputs takes what that one does: which side of a join, not the table of a filter, which takes no other. */
  private intoSaid(wire: Pick<Wired, "to">): string {
    const inputs = this.kindOf(wire.to.node)?.inputs ?? [];
    const type = inputs.find((pin) => pin.name === wire.to.pin)?.type;
    const title = this.titleOf(wire.to.node);
    return inputs.filter((pin) => pin.type === type).length > 1 ? `${this.inputSaid(wire)} of ${title}` : title;
  }

  /** A conduit run, as Undo names it: in this display's words, which the bench's would not be. */
  private feedsSaid(wire: Wired): string {
    return `${this.outputSaid(wire)} feeds ${this.inputSaid(wire)} of ${this.titleOf(wire.to.node)}`;
  }

  /** A conduit taken out, as Undo names it. */
  private cutSaid(wire: Pick<Wired, "to">): string {
    return `conduit into ${this.inputSaid(wire)} of ${this.titleOf(wire.to.node)} taken out`;
  }

  /** The display asks which of the conduits that could be run is meant, where the hand let go: a pad for each, saying what it would take the place of. */
  private askWhich(base: OpenBlueprint["now"], wires: readonly Wired[], lifted: Wired | null, where: { readonly x: number; readonly y: number }, onward: boolean): void {
    const { asked, choices } = questionOf(base, this.setting.kit, wires);
    const box = this.body.getBoundingClientRect();
    const seen = this.seenOfDecks();
    const { scrollLeft, scrollTop } = this.body;
    this.say(`Say which, at the pads; ${this.hands() === "fingers" ? "a tap elsewhere" : "Escape"} lets the conduit go.`);
    this.panels.toggle("which", (closed) =>
      openChoice(
        this.body,
        // Where the hand let go, in the decks' own pixels, which on the whole window scroll inside them; whole inside what is seen of
        // them, below the line held at their top, which says how to answer it, and above the site's prompt, as the menu of kinds.
        { left: Math.max(8, Math.min(where.x - box.left, box.width - 260)) + scrollLeft, top: where.y - box.top + scrollTop, room: { top: seen.top + 6 + scrollTop, bottom: seen.bottom - 8 + scrollTop } },
        asked,
        choices,
        (at) => {
          const wire = wires[at];
          if (wire) this.join(base, wire, lifted, onward);
        },
        () => {
          closed();
          this.say();
        },
      ),
    );
  }

  /** A conduit asked for at a pad beside an output: the module pressed next is what it feeds. Asked for again, it is let go. */
  private feed(node: string, pin: string): void {
    const { running } = this;
    this.closeMenu();
    this.running = running && !running.held && running.from.node === node && running.from.pin === pin ? null : { from: { node, pin, port: pin }, lifted: null, held: false, asked: this.work.now };
    this.render();
    if (this.running) this.nearestTaker();
  }

  /** The conduit into an input, taken out: the input is written by hand again, or, where no hand writes it, a table, its list asks again where it reads from. */
  private cut(node: string, pin: string): void {
    this.work.edit(withoutWires(this.work.now, { node, pin }, "input"), this.cutSaid({ to: { node, pin } }));
    this.work.tell("Conduit taken out. Undo brings it back.");
  }

  /** The conduit being run is let go of, and nothing is changed. */
  private endRun(): void {
    this.letGo?.();
    this.running = null;
    this.render();
  }

  /** The blueprint as text, for whatever the pads do not reach; pressed again, put away. */
  private toggleText(): void {
    this.toggle("text", (closed) =>
      // In the display's own words, which the blueprint open says everything in: One module a line.
      openTextPanel(this.body, { text: this.work.text(), draft: this.work.draft, kit: this.setting.kit, chosen: this.chosen === null ? [] : [this.chosen] }, { applied: (text) => this.rewrite(text), kept: (draft) => this.work.keep(draft) }, closed, this.work.phrases),
    );
    if (this.panels.kind === "text") this.setting.told?.("text");
  }

  /**
   * The blueprint as a text written by hand says it is now, every module
   * the text still names kept on the row it stands on, as once a hand has
   * put one on another row: the display only finds a place for what the
   * text names anew. Laid out again, a line written above another put the
   * module it named on that one's row, and moved every one under it down.
   * A text that changes nothing does nothing: drawn again, the blueprint as
   * it was keeps the layout it had, the display's or a hand's.
   */
  private rewrite(text: string): void {
    // What the text makes starts from the rows every module is drawn on, as a state not drawn yet starts from the last.
    this.last = new Map(this.laid().modules.map((module) => [module.id, module.row]));
    this.work.rewrite(text);
  }

  /**
   * A panel opened over the display in place of any other, or, its own pad
   * pressed again, put away: however it closes, the display knows it has,
   * and its pad says whether it is open. Opened, it is brought whole into view: it opens at the top of the decks,
   * which on a phone is under the pads and a long way down the window, and
   * the page's twenty blueprints ran on below its foot.
   */
  private toggle(kind: PanelKind, show: (closed: () => void) => () => void): void {
    const pad = this.keys[kind];
    // The pad that opens it takes the keyboard first, for the panel to give it back there once it closes: a press gave it
    // none in Safari or on a phone, and Escape in the text left it on the page's body, where the site's prompt takes a letter.
    if (this.panels.kind !== kind) pad.focus({ preventScroll: true });
    this.panels.toggle(kind, show, (open) => pad.setAttribute("aria-expanded", String(open)));
    if (this.panels.kind === kind) this.body.lastElementChild?.scrollIntoView?.({ block: "nearest" });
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

  /** The page's blueprints, and those the reader began, to open any of them here, and to rename or throw away one of the reader's; pressed again, put away. */
  private toggleExamples(): void {
    const { work } = this;
    this.toggle("examples", (closed) =>
      openExamples(this.body, work.examples, work.example, (example) => this.open(example), closed, (example) => work.mine(example), {
        isYours: (example) => work.isYours(example),
        rename: (example, title) => this.rename(example, title),
        throwAway: (example) => this.throwAway(example),
      }),
    );
  }

  /** Where the data of a new blueprint of the reader's own comes from, asked; pressed again, put away. */
  private toggleNew(): void {
    const sources = this.work.sources().map((kind) => ({ kind: kind.name, title: kind.title, summary: kind.summary, shelf: kind.shelf }));
    this.toggle("new", (closed) => openNew(this.body, sources, (kind) => this.begin(kind), closed));
  }

  /** A blueprint of the reader's own, begun from the source chosen, and open here: its source the module asked, so that Next offers what could come after it. */
  private begin(kind: string): void {
    this.forgetHand();
    this.last = NOWHERE;
    this.work.begin(kind);
    this.tellAbout();
    this.focus.relabel();
    this.choose(this.work.now.nodes[0]?.id ?? null);
  }

  /**
   * The first picture a blueprint of the reader's own was given, drawn: on
   * the whole window, brought into view, its source still the module asked,
   * whose next steps stand right over the board, which on a phone was a
   * screen and more below them. In the page, which offers no New, a
   * picture comes only to one opened or loaded again, maybe while the
   * reader reads on: the page is theirs to scroll.
   */
  private pictured(picture: string): void {
    if (this.focus.open) this.board.reveal(picture);
  }

  /** A blueprint of the reader's own called something else: said at the top of the display, and in the window's title, at once. */
  private rename(example: Example, title: string): void {
    this.work.rename(example, title);
    this.tellAbout();
    this.focus.relabel();
  }

  /**
   * A blueprint of the reader's own thrown away: the one open, left for the
   * page's first, which the blueprint open opens in its place, as it opens
   * one begun, since the reader opened no other: counted, it would be.
   */
  private throwAway(example: Example): void {
    const open = example === this.work.example;
    if (open) {
      this.forgetHand();
      this.last = NOWHERE;
    }
    this.work.throwAway(example);
    // Said again with one fewer to leaf through.
    this.tellAbout();
    if (open) this.focus.relabel();
  }

  /** The blueprint after the one open, or before it, round and round: the page's, and then the reader's own, leafed through. */
  private flip(by: number): void {
    const { examples } = this.work;
    const at = examples.indexOf(this.work.example);
    const next = examples[(at + by + examples.length) % examples.length];
    if (next) this.open(next);
  }

  /** What pressing does, said where the pads are; pressed again, put away. */
  private toggleHelp(): void {
    this.toggle("help", (closed) => openHelp(this.body, { label: "How this display is worked", lines: HELP, keys: KEYS, className: "lc-help" }, closed));
  }

  /** The flow along the conduits, let go on or put to rest: whatever moves all the while has a pad that stops it. */
  private toggleFlow(): void {
    this.flowing = !this.flowing;
    this.showFlow();
  }

  private showFlow(): void {
    this.element.classList.toggle("flowing", this.flowing && this.onScreen);
    this.keys.flow.setAttribute("aria-pressed", String(this.flowing));
  }

  /** Given the whole window, or given it back: the way out shown, or the way in, what was opened there put away, and the board told, under the schematic there. */
  private focusChanged(): void {
    const { open } = this.focus;
    if (!open) this.putAway();
    this.board.onTheWholeWindow(open);
    this.keys.back.hidden = !open;
    this.keys.new.hidden = !open;
    this.keys.full.hidden = open;
    this.keys.browserFull.hidden = !open || !this.focus.browserFullOffered;
    this.keys.browserFull.setAttribute("aria-pressed", String(this.focus.browserFull));
  }

  private listen(): void {
    // A finger has no pointer to rest on the line for its title, where a phone's three lines cut it short: pressed, it shows the whole.
    this.status.addEventListener("click", () => this.status.classList.toggle("whole"));
    this.schematic.addEventListener("pointerdown", (event) => this.pressed(event));
    this.schematic.addEventListener("click", (event) => {
      if (this.swallow) return void (this.swallow = false);
      // A conduit asked for at a pad is ended by the press after it: on a module, it feeds it.
      if (this.running) return this.drop(this.endAt(event.target), { x: event.clientX, y: event.clientY });
      const module = (event.target as Element | null)?.closest<HTMLElement>("[data-node]");
      // A module pressed again is let go of, and so is one left by pressing where none stands.
      this.choose(module?.dataset["node"] && module.dataset["node"] !== this.chosen ? module.dataset["node"] : null);
    });
    this.element.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        // One thing let go of, in the order every bench keeps; with nothing left, Escape is the whole window's, which gives the page back.
        if (!event.defaultPrevented && !event.isComposing && this.dismiss()) event.preventDefault();
        return;
      }
      // What is typed in a field is its own, but Undo and Redo, which are the display's there too, as at every bench: what was typed is
      // one step, which Undo takes back whole. A panel over the display keeps every key. The display itself, a dialog on the whole window,
      // is neither.
      const within = (selector: string) => {
        const found = (event.target as Element).closest(selector);
        return found !== null && found !== this.element;
      };
      const on = within("[role=dialog]") ? "panel" : within("input, select, textarea, [contenteditable]") ? "field" : "canvas";
      const command = keyCommandOf(event, on);
      if (command === "undo") this.work.undo();
      else if (command === "redo") this.work.redo();
      else if (on !== "canvas") return;
      else if ((event.key === "Delete" || event.key === "Backspace") && this.chosen !== null) this.remove(this.chosen);
      else if (event.altKey && (event.key === "ArrowDown" || event.key === "ArrowUp") && this.chosen !== null) this.nudge(event.key === "ArrowDown" ? 1 : -1);
      else return;
      event.preventDefault();
    });
  }
}
