import { el } from "../../browser/el";
import { keyboardKept } from "../../browser/keyboardKept";
import { titled } from "../../browser/titled";
import type { Blueprint, PinRef, PlacedNode, Wire } from "../../blueprint/Blueprint";
import { duplicated } from "../../blueprint/duplicated";
import type { Example } from "../../blueprint/examplesOf";
import { freshId } from "../../blueprint/freshId";
import type { Kit } from "../../blueprint/kitOf";
import { LEGIBLE } from "../../blueprint/LEGIBLE";
import { lineageOf } from "../../blueprint/lineageOf";
import { movedBy } from "../../blueprint/movedBy";
import { NODE } from "../../blueprint/NODE";
import type { Literal } from "../../blueprint/NodeKind";
import { noAnswerOf } from "../../blueprint/noAnswerOf";
import { nodeShapeOf, type Point } from "../../blueprint/nodeShapeOf";
import { parseBlueprint } from "../../blueprint/parseBlueprint";
import { peekOf } from "../../blueprint/peekOf";
import { tag } from "../../blueprint/tag";
import { tidyBlueprint } from "../../blueprint/tidyBlueprint";
import { wirePath } from "../../blueprint/wirePath";
import { wireRefused } from "../../blueprint/wireRefused";
import { workedOutBy } from "../../blueprint/workedOutBy";
import { withNode } from "../../blueprint/withNode";
import { withoutWires } from "../../blueprint/withoutWires";
import { withTitle } from "../../blueprint/withTitle";
import { withWire } from "../../blueprint/withWire";
import type { Bench, BenchSetting } from "../../plugin/Bench";
import type { Vocabulary } from "../../plugin/Vocabulary";
import { Camera, type Fitting } from "../Camera";
import { footSaid } from "../footSaid";
import { type KeyCommand, keyCommandOf, type KeyedOn } from "../keyCommandOf";
import type { Dragged, Offer } from "../kindsFor";
import { landingOf } from "../landingOf";
import { menuPlacement } from "../menuPlacement";
import { OpenBlueprint, type Put, type StepPlaced } from "../OpenBlueprint";
import { PanelSlot } from "../PanelSlot";
import { pinAt, type PinFound } from "../pinAt";
import { placedAfter } from "../placedAfter";
import { placedAnew } from "../placedAnew";
import { plusesOf } from "../plusesOf";
import { refusedSaid } from "../refusedSaid";
import { type Scene, sceneOf } from "../sceneOf";
import { type Placing, spotFor } from "../spotFor";
import { type WorkbenchSaid, workbenchSaid } from "../workbenchSaid";
import { BoardView } from "./BoardView";
import { FocusMode } from "./FocusMode";
import { NextRowView } from "./NextRowView";
import { NodeView } from "./NodeView";
import { openExamples } from "./openExamples";
import { openHelp } from "./openHelp";
import { openNew } from "./openNew";
import { openKindMenu } from "./openKindMenu";
import { openPeek, type Peek } from "./openPeek";
import { openTextPanel } from "./openTextPanel";
import { openWhich } from "./openWhich";
import { seenRoomOf } from "./seenRoomOf";
import { SignLineView } from "./SignLineView";

/** Where a workbench stands, and what it is handed: what any bench is. */
export type WorkbenchSetting = BenchSetting;

type Gesture =
  | { readonly kind: "pan"; readonly x: number; readonly y: number; readonly from: { x: number; y: number }; moved: boolean }
  | { readonly kind: "move"; readonly ids: readonly string[]; readonly from: { x: number; y: number }; readonly before: Blueprint; moved: boolean }
  | {
      readonly kind: "wire";
      readonly end: PinFound;
      readonly type: string;
      at: { x: number; y: number };
      readonly detached: Wire | null;
      readonly before: Blueprint;
      /** The pin pressed, where on the screen, and whether the hand has gone from there since: one let go where it came down was pressed, not dragged. */
      readonly pressed: PinFound;
      readonly x: number;
      readonly y: number;
      moved: boolean;
    }
  /** A press while a dot is held: on a box, which then reads it, or anywhere else, which lets it go; or, once it moves, the canvas moved about, the dot still held. */
  | { readonly kind: "aim"; readonly x: number; readonly y: number; readonly from: { x: number; y: number }; moved: boolean; readonly on: string | null }
  | { readonly kind: "marquee"; readonly from: { x: number; y: number }; at: { x: number; y: number }; readonly base: ReadonlySet<string> };

const SVG = "http://www.w3.org/2000/svg";
/** The panels opened over the bench from its bar, one at a time, each by a button of its own, which says whether it is open. */
const PANELS = ["examples", "new", "text", "help"] as const;
type PanelKind = (typeof PANELS)[number];
/** What Fit does: no further than its titles can be read, so the whole of a big blueprint is not seen. */
const FIT = "Fit as much of the blueprint into view as can be read (F)";
/** What on the canvas takes a press of its own, a field, a button, the menu, a question, a name being written: the canvas hears nothing of it. */
const PRESSED_APART = ".wb-menu, .wb-which, .wb-edit, .wb-promote, .wb-rename, .wb-peek, .wb-peek-panel, .wb-plus, [contenteditable]";
/** Half a fingertip, in pixels on the screen: under fingers a dot is taken by a tap that far from it, the nearest, as a phone sizes what a finger presses, 44 pixels across. */
const FINGERTIP = 22;
/** How far, in pixels on the screen, a press may wander and still be let go where it came down, a click or a tap: a finger's further than a mouse's. */
const STILL = { finger: 10, hand: 4 };
/** How far from a pin, in the blueprint's units, a wire let go still finds it, as pinAt has it: under fingers, a fingertip on the screen, where that is further. */
const PIN_REACH = 14;
/** How much room the question of which input takes, in pixels, as its stylesheet draws it: its width, its words, and each answer, a fingertip tall. */
const WHICH = { width: 240, head: 52, row: 46 };
/** How much nearer + or a double-click comes, and − goes further: from as far as Fit looks, two presses of + draw a title more than twice as big, and two of − show more than twice as much across. */
const STEP = 1.5;
/** How long the wheel rests, in milliseconds, before its next turn is a train of its own: a hand's turns, and the glide after them, come far closer. */
const WHEEL_TRAIN = 200;
/** How long, in milliseconds, the ＋ on a wire the pointer has left stays there: long enough for a hand to reach it across the canvas, from wherever along the wire it was. */
const PLUS_STAYS = 1200;

/**
 * A blueprint worked on in the page: the canvas, where its nodes stand and
 * its wires run, and the board, with its dials and its pictures. Every edit
 * is a new blueprint, kept for undoing; every blueprint is run again at once,
 * only what changed running; and a file still on its way is waited for. The
 * hands are Unreal's: drag from a pin to wire it, drop a wire in empty space
 * for the menu of what fits, drag a node by its title, drag the canvas to
 * move about, and Ctrl and the wheel to zoom. Given the whole window, it is
 * worked on there, fingers and all; Escape lets go of one thing at a time,
 * and, with nothing left, gives the page back.
 */
export class Workbench implements Bench {
  readonly element: HTMLElement;
  /** The blueprint open here: its history, its runs, the reader's own version of it. The workbench draws it, and hands it what hands do. */
  private readonly work: OpenBlueprint;
  private preview: Blueprint | null = null;
  private selection = new Set<string>();
  /** The picture of the board asked how it is worked out, the node that works it out, chosen, and what was said of it: what the picture stands on is lit for as long as that node is the one chosen, and said to be no longer. */
  private traced: { readonly picture: string; readonly by: string; readonly said: string } | null = null;
  private chosenWire: Wire | null = null;
  private gesture: Gesture | null = null;
  /** The output whose dot was pressed and let go, held for the box pressed next to read, and what the line says meanwhile. */
  private held: { readonly from: PinRef; readonly said: string } | null = null;
  /** When the wheel last turned on the bench, and whether that train of turns began over the canvas. */
  private wheeling = { at: Number.NEGATIVE_INFINITY, onCanvas: false };
  private readonly camera = new Camera();
  private readonly canvas: HTMLElement;
  private readonly world: HTMLElement;
  private readonly wires: SVGSVGElement;
  private readonly nodes: HTMLElement;
  private readonly marquee: HTMLElement;
  /** The ＋s on the wires a step can be put in on, over the canvas, at the size of a button however near it is looked at. */
  private readonly pluses = el("div", { class: "wb-pluses" });
  /** What the ＋s drawn were drawn for, so that they are drawn again only when that changes, and the one under the pointer, or the keyboard, is the one pressed. */
  private plusesDrawn = "";
  /** The wire under a hand's pointer, which a ＋ stands on; and the wait before it is let go, once the pointer has left it. */
  private pointedWire: Wire | null = null;
  private pointedLeft: ReturnType<typeof setTimeout> | undefined;
  /** What the last press on the canvas began on: a ＋ is pressed only by a press that began on it, not by the tap that drew it there. */
  private pressedOn: EventTarget | null = null;
  /** Whether the last press on the canvas was a finger's, whose double tap comes nearer even on a title, which a hand's renames. */
  private pressedByFinger = false;
  /** Under the canvas, what can be done with the node chosen alone: Rename, Take out, and what could come after it, a click away. */
  private readonly next: NextRowView;
  /** The line along the top of the canvas: what was just done, and what is under the pointer. */
  private readonly signs: SignLineView;
  /** What the menu open asks for, said while it is open. */
  private menuSaid: string | null = null;
  /**
   * The press that put the menu away, where doing so was said: a wire pulled
   * off its input let go. The menu hears a press before the canvas does, so
   * the canvas hears that press next, and would wipe what it said, as it
   * wipes what was said before a press.
   */
  private saidBy: Event | null = null;
  private readonly about: HTMLElement;
  private readonly board: BoardView;
  private readonly views = new Map<string, NodeView>();
  private readonly buttons: Record<PanelKind | "add" | "undo" | "redo" | "reset" | "fit" | "full" | "back" | "browserFull", HTMLButtonElement>;
  /** Beside Reset, whose the blueprint open is: the page's own, or yours, which Reset takes back to the page's. */
  private readonly whose = el("span", { class: "wb-whose" });
  /** The bench given the whole window, and given back. */
  private readonly focus: FocusMode;
  /** How big the canvas was when last measured: once it is another size, the view follows. Nothing, before it had a size at all. */
  private room: { readonly width: number; readonly height: number } | null = null;
  private readonly roomWatched: ResizeObserver | undefined;
  private closeMenu: (() => void) | null = null;
  /** The look open at what an output gives, if one is, and which output it looks at, so that it follows the run. */
  private peeked: { readonly id: string; readonly pin: string; readonly peek: Peek } | null = null;
  /** The panel open over the bench, if one is — the page's examples, the text, the help — one at a time. */
  private readonly panels = new PanelSlot();
  /**
   * Where a panel opens: right after the bar, where its last row ends, so
   * that none covers a button of it however many rows it wraps to on a
   * phone, the one that puts it away pressed again among them; and so it is
   * read next after the bar, where it stands.
   */
  private readonly underBar = el("div", { class: "wb-under-bar" });
  /** +, − and Fit, over the canvas's right edge, which Fit leaves room for. */
  private readonly zoomGroup: HTMLElement;
  private pinches = new Map<number, { x: number; y: number }>();
  /** The examples each kind of node is found in, worked out the first time the menu asks. */
  private seen: Map<string, string[]> | null = null;
  /** Where everything of the blueprint shown stands, worked out once for each blueprint it is. */
  private scened: { readonly blueprint: Blueprint; readonly scene: Scene } | null = null;
  /** What each key the canvas answers does: which key means what is keyCommandOf's to say. Letting go is dismiss's, one thing at a time. */
  private readonly keyDoes: Readonly<Record<Exclude<KeyCommand, "let-go">, () => void>> = {
    add: () => this.openMenu(null, undefined),
    fit: () => this.fit(),
    remove: () => this.remove(),
    undo: () => this.step("undo"),
    redo: () => this.step("redo"),
    duplicate: () => this.duplicate(),
    all: () => {
      this.choose(this.work.now.nodes.map((node) => node.id));
      this.render();
    },
  };

  /** Everything it says, in the canvas's own words for the parts of a blueprint, or in those it is told. */
  private readonly phrases: WorkbenchSaid;

  /** @param words other words for the parts of a blueprint than the canvas's own, where a feature brings them behind a flag */
  constructor(
    private readonly setting: WorkbenchSetting,
    words?: Vocabulary,
  ) {
    const phrases = workbenchSaid.in(words);
    this.phrases = phrases;
    this.work = new OpenBlueprint(setting, () => this.drawn(), { positions: true }, words, (picture) => this.pictured(picture));
    this.next = new NextRowView((chosen, label) => this.follow(chosen, label), phrases, {
      rename: (chosen) => this.views.get(chosen)?.rename(),
      takeOut: (chosen) => this.takeOut([chosen]),
    });
    this.signs = new SignLineView(phrases);

    this.wires = document.createElementNS(SVG, "svg");
    this.wires.classList.add("wb-wires");
    this.nodes = el("div", { class: "wb-nodes" });
    this.world = el("div", { class: "wb-world" }, this.wires, this.nodes);
    this.marquee = el("div", { class: "wb-marquee", hidden: true });
    this.canvas = el("div", { class: "wb-canvas", tabindex: 0, role: "application", "aria-label": phrases.bench.canvasLabel }, this.world, this.pluses, this.marquee, el("p", { class: "wb-blank" }, this.touching() ? phrases.blank.fingers : phrases.blank.hand));
    this.about = el("p", { class: "bp-about wb-about" });
    this.board = new BoardView(
      {
        turn: (node, value, done) => this.write(node, "value", value, done),
        // How a picture is worked out, or what holds it back, asked of the board: counted, as the canvas finding a node for itself is not.
        find: (node) => {
          this.setting.told?.("traced");
          this.find(node);
        },
        trace: (picture) => {
          this.setting.told?.("traced");
          this.trace(picture);
        },
        point: (node, holds) => this.point(node, holds),
        pointHow: (picture) => this.pointHow(picture),
        rename: (node, title) => this.edit(withTitle(this.work.now, node, title)),
        undo: () => this.step("undo"),
        redo: () => this.step("redo"),
      },
      phrases,
      ["bars", "lines", "scatter"].map((name) => setting.kit.kinds.get(name)?.title ?? name),
    );

    const button = (label: string, title: string, act: () => void, extra = "") => {
      const made = el("button", { type: "button", title, "aria-label": title, class: extra }, label);
      made.addEventListener("click", act);
      return made;
    };
    this.buttons = {
      // Offered while there is another blueprint to open: the page's, or one the reader began.
      examples: button("Examples", "Open another blueprint here: one of the page's examples, or one of your own", () => this.toggleExamples(), "wb-examples-button"),
      // Offered on the whole window, which is where a blueprint is made: in the page, it stands among the page's words.
      new: button("New", "New: begin a blueprint of your own, from where its data comes from", () => this.toggleNew(), "wb-new-button"),
      text: button("Text", "The blueprint as text, to read, copy or write", () => this.toggleText()),
      help: button("?", "Help: how to use it", () => this.toggleHelp(), "wb-help-button"),
      // It takes the keyboard first, for the menu to give it back there, as a panel gives it back to its own button: a press gave it none in Safari or on a phone.
      add: button(phrases.bench.add, phrases.bench.addTitle, () => {
        this.buttons.add.focus({ preventScroll: true });
        this.openMenu(null, undefined);
      }, "wb-add"),
      undo: button("Undo", "Undo (Ctrl+Z)", () => this.step("undo")),
      redo: button("Redo", "Redo (Ctrl+Shift+Z)", () => this.step("redo")),
      reset: button("Reset", "Reset the blueprint to what the page wrote", () => this.reset()),
      fit: button("Fit", FIT, () => this.fit()),
      full: button("Full screen", "Full screen: work on it on the whole window (Esc gives the page back)", () => this.focus.enter(this.buttons.full), "wb-full-button"),
      // On a phone it says only ← Back, where the words after it would take the bar a row more, the canvas's room, on the window it gives back.
      back: button("← Back", "Back to the page (Esc)", () => this.focus.leave(), "wb-back"),
      browserFull: button("⤢", "Hide the browser's own frame too", () => this.focus.toggleBrowserFull(), "wb-browser-full"),
    };
    this.buttons.back.append(el("span", { class: "wb-back-more" }, " to the page"));
    for (const kind of PANELS) this.buttons[kind].setAttribute("aria-expanded", "false");
    // Under fingers, which scroll the page over a canvas in it, the canvas is worked on on the whole window: the way there is over it.
    const workOn = button("Work on it", "Work on it on the whole window, with your fingers", () => this.focus.enter(workOn), "wb-work-on");
    // Over the canvas, at its foot, where a map keeps them and a thumb finds them: a reader who cannot pinch, or turn a
    // wheel with Ctrl held, still comes nearer and goes further, and Fit stands by what it fits.
    const zoom = el("div", { class: "wb-zoom", role: "group", "aria-label": "Zoom" }, button("+", "Zoom in", () => this.zoomBy(STEP)), button("−", "Zoom out", () => this.zoomBy(1 / STEP)), this.buttons.fit);
    this.zoomGroup = zoom;
    const bar = el(
      "div",
      { class: "wb-bar", role: "toolbar", "aria-label": "Blueprint" },
      this.buttons.back,
      this.buttons.examples,
      this.buttons.new,
      this.buttons.add,
      this.buttons.undo,
      this.buttons.redo,
      button("Tidy", phrases.bench.tidyTitle, () => this.tidy()),
      this.buttons.text,
      button("Link", "Copy a link to the blueprint as it is now", () => void this.share()),
      // Whose the blueprint is stands with Reset, which takes it back to the page's: one piece, which a bar that wraps never parts.
      el("span", { class: "wb-reset" }, this.buttons.reset, this.whose),
      this.buttons.help,
      this.buttons.browserFull,
      this.buttons.full,
    );
    // Marked a bench, so the site's prompt, which takes a letter typed anywhere, leaves the keys pressed here to it. The line
    // along the top of the canvas comes after it, though it is drawn above it: so it is painted over what scrolls under it
    // with no z-index, which would lift it over the prompt as well, standing at the foot of the window over whatever is there.
    this.element = el("div", { class: "workbench", "data-bench": "workbench" }, bar, this.underBar, this.about, el("div", { class: "wb-main" }, el("div", { class: "wb-stage" }, this.canvas, this.signs.element, zoom, workOn, this.next.element), this.board.element));
    // The stylesheet draws a node at the sizes a wire is drawn to: it is told them, so the two cannot drift apart.
    for (const [name, size] of Object.entries(NODE)) this.element.style.setProperty(`--bp-${name}`, `${size}px`);
    this.focus = new FocusMode(this.element, {
      title: () => this.work.example.title,
      dismiss: () => this.dismiss(),
      home: () => this.canvas,
      wake: () => this.wake(),
      changed: () => this.focusChanged(),
      entered: () => this.setting.told?.("full"),
    });
    this.focusChanged();
    // The canvas changes size with the window, a phone turned, the whole window taken or given back: the view follows it.
    this.roomWatched = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.roomChanged()) : undefined;
    this.roomWatched?.observe(this.canvas);

    this.listen();
    if (this.work.still) this.board.showStill(this.work.still);
    this.tellAbout();
    this.render();
  }

  /** One of the page's examples, open here: as the reader left it, if they did, and Reset going back to it. */
  open(example: Example): void {
    if (example === this.work.example) return;
    this.forgetHand();
    this.work.open(example);
    this.tellAbout();
    this.focus.relabel();
    this.fit();
  }

  /**
   * The last thing opened or taken on the bench let go of, one at a time, in
   * the order every bench keeps: the menu, a look at an output, a panel; what
   * a hand is dragging, or a dot it holds; the keyboard in a node's field,
   * given back to the canvas it is on; the nodes, or the wire, chosen. Says whether there was
   * anything: with nothing left, Escape gives the page back.
   */
  dismiss(): boolean {
    if (this.closeMenu) {
      this.closeMenu();
      return true;
    }
    if (this.peeked?.peek.open) {
      this.peeked.peek.close();
      return true;
    }
    if (this.panels.close()) return true;
    if (this.gesture) {
      this.stopGesture();
      return true;
    }
    if (this.held) {
      this.letGo();
      return true;
    }
    const active = document.activeElement;
    if (active && active !== this.canvas && this.element.contains(active) && this.keyedOn(active) === "field") {
      if (this.canvas.contains(active)) {
        this.canvas.focus({ preventScroll: true });
        return true;
      }
      // A dial on the board keeps the keyboard: the canvas may be a screen away from it, where a keyboard is lost. In the page there is nothing more to let go of; on the whole window, what is chosen, and then the window.
      if (!this.focus.open) return false;
    }
    if (this.selection.size > 0 || this.chosenWire) {
      this.choose([]);
      this.render();
      return true;
    }
    return false;
  }

  /**
   * Whatever a hand held in the blueprint open, let go of before another
   * takes its place: nodes or a wire chosen, a drag under way, a dot held,
   * the menu, a look at an output, a panel open over it. None of it means anything in
   * the next: a wire still chosen there was taken away by the next Delete,
   * and a drag let go of there wrote the last blueprint back over it.
   */
  private forgetHand(): void {
    this.closeMenu?.();
    this.peeked?.peek.close();
    this.closePanel();
    this.dropGesture();
    this.letGo();
    this.selection.clear();
    this.chosenWire = null;
  }

  /** The panel open over the bench put away, if one is, the keyboard given to the canvas if it was in it, where it would be left nowhere: says whether one was. */
  private closePanel(): boolean {
    if (this.element.querySelector(".wb-examples, .wb-text, .wb-help")?.contains(document.activeElement)) this.canvas.focus({ preventScroll: true });
    return this.panels.close();
  }

  /** What a hand is doing on the canvas, stopped and drawn so: a rectangle stopped gives back what it took in, the chosen as they were before it was drawn. */
  private stopGesture(): void {
    const { gesture } = this;
    this.dropGesture();
    if (gesture?.kind === "marquee") this.selection = new Set(gesture.base);
    this.render();
  }

  /**
   * The whole window given back, what was opened there to work is put away:
   * the menu and a look at an output stand where that canvas had them, past
   * the edges of the page's; the help and the examples would stand over the
   * page's board; a drag is stopped where it is, and a dot held let go of,
   * since a finger there scrolls the page. What is chosen stays, and so does
   * the text, with whatever was typed in it.
   */
  private putAway(): void {
    this.closeMenu?.();
    this.peeked?.peek.close();
    if (this.panels.kind !== "text") this.panels.close();
    if (this.gesture) this.stopGesture();
    this.letGo();
  }

  /**
   * Whatever a hand is doing on the canvas, stopped where it is, writing
   * nothing: a node dragged stands where it stood, a wire drawn is gone, a
   * rectangle is no longer drawn. What it would have written when let go is
   * worked out from the blueprint as the hand found it, and would undo
   * whatever was done to it since.
   */
  private dropGesture(): void {
    // Where a wire being dragged would go is said no longer.
    if (this.gesture?.kind === "wire") this.signs.point(null);
    this.gesture = null;
    this.preview = null;
    this.marquee.hidden = true;
    // What a dot held lights is lit again by the drawing that follows, as long as it is held.
    this.clearFits();
  }

  /** What the example open is called, and what it is about, above the canvas. */
  private tellAbout(): void {
    const { title, about } = this.work.example;
    this.about.hidden = !title;
    this.about.title = about;
    this.about.replaceChildren(el("strong", {}, title), about ? ` ${about}` : "");
  }

  /** A blueprint written by someone else — an agent — put on the canvas as an edit, so that Undo and Reset still work. */
  ask(text: string): void {
    this.forgetHand();
    this.work.ask(text);
    this.fit();
  }

  /** Near the screen: run the blueprint, and from now on whenever it changes. */
  wake(): void {
    this.work.wake();
  }

  /** The blueprint shown: being dragged, or as it stands. */
  private get blueprint(): Blueprint {
    return this.preview ?? this.work.now;
  }

  /** Where everything of the blueprint shown stands: what draws it, what a hand presses or takes in, where a node added stands and what the view moves to all read it. */
  private get scene(): Scene {
    const { blueprint } = this;
    if (this.scened?.blueprint !== blueprint) this.scened = { blueprint, scene: sceneOf(blueprint, this.setting.kit) };
    return this.scened.scene;
  }

  /** Put on the page, and looking at all of it. */
  placed(): void {
    this.fit();
  }

  stop(): void {
    this.work.stop();
    clearTimeout(this.pointedLeft);
    this.forgetHand();
    this.focus.stop();
    this.roomWatched?.disconnect();
  }

  /**
   * A new blueprint, done by a hand on the canvas, kept for undoing, drawn, kept, and run: what was being dragged is let go of.
   *
   * @param said the step in words, where the button pressed names it better than what changed: Tidy
   */
  private edit(next: Blueprint, said?: string): void {
    this.preview = null;
    this.work.edit(next, said);
  }

  /**
   * Told by the blueprint open here that it changed, or that a run of it
   * ended: what is no longer there is no longer chosen — a node, or a wire
   * that Undo, Reset or the text took away, which was still said to be
   * chosen, and which Delete then said it took away — nor held, a dot whose
   * node has gone; and all of it is drawn again.
   */
  private drawn(): void {
    const { nodes, wires } = this.work.now;
    const ids = new Set(nodes.map((node) => node.id));
    this.selection = new Set([...this.selection].filter((id) => ids.has(id)));
    const chosen = this.chosenWire;
    if (chosen && !wires.some(({ from, to }) => from.node === chosen.from.node && from.pin === chosen.from.pin && to.node === chosen.to.node && to.pin === chosen.to.pin)) this.chosenWire = null;
    const { held } = this;
    if (held && !this.scene.declared(held.from.node, held.from.pin, "output")) this.letGo();
    this.followPeek();
    this.render();
  }

  /** A look open at an output shows what it gives now, a dial played, a file come, Undo pressed with the keyboard; and is closed once what it looked at is gone. */
  private followPeek(): void {
    const { peeked } = this;
    if (!peeked?.peek.open) return;
    const look = this.lookAt(peeked.id, peeked.pin);
    if (look) peeked.peek.show(look.html);
    else peeked.peek.close();
  }

  private step(way: "undo" | "redo"): void {
    this.preview = null;
    if (way === "undo") this.work.undo();
    else this.work.redo();
  }

  private reset(): void {
    this.work.reset();
    this.fit();
  }

  // ---- drawing

  private render(): void {
    // What is drawn again may take away, or switch off, what the keyboard is on: a node gone, the offers of what could come next once nothing is chosen, Undo.
    const keyboard = this.element.contains(document.activeElement);
    const blueprint = this.blueprint;
    const { kit } = this.setting;
    const dials = new Map(this.work.dials().map((dial) => [dial.node, dial]));
    const quiet = noAnswerOf(blueprint, kit);
    const { report } = this.work;
    const traced = this.tracing();
    const seen = new Set<string>();
    for (const node of blueprint.nodes) {
      seen.add(node.id);
      let view = this.views.get(node.id);
      if (!view) {
        view = new NodeView(
          kit,
          node.id,
          {
            write: (id, pin, value, done) => this.write(id, pin, value, done),
            promote: (id, pin) => this.promote(id, pin),
            rename: (id, title) => this.edit(withTitle(this.work.now, id, title)),
            peek: (id, pin, anchor) => this.peek(id, pin, anchor),
          },
          this.phrases,
        );
        this.views.set(node.id, view);
        this.nodes.append(view.element);
      }
      const dial = dials.get(node.id);
      const result = this.work.evaluation.get(node.id);
      view.show({
        node,
        result,
        wiredIn: this.scene.wiredInto(node.id),
        wiredOut: this.scene.wiredOutOf(node.id),
        editors: dial ? new Map([["value", dial.editor]]) : this.work.editorsOf(node),
        selected: this.selection.has(node.id),
        // A dial says what it is set to as the board does: a station by its name, not its code.
        ...(dial && { foot: this.phrases.bench.dialFoot(dial.said) }),
        ...(result?.state === "blocked" && { holder: this.scene.title(result.by) }),
        changesNoAnswer: quiet.has(node.id),
        changed: report?.changed.has(node.id) === true,
      });
      view.element.classList.toggle("lineage", traced?.lit.has(node.id) === true);
    }
    for (const [id, view] of this.views)
      if (!seen.has(id)) {
        view.element.remove();
        this.views.delete(id);
      }
    this.drawWires(traced?.lit);
    // Drawn again, a node may have drawn its pins anew: what can read a dot held is lit again.
    if (this.held) this.markFits({ ...this.held.from, side: "output" });
    if (!this.gesture) this.offerNext();
    if (this.work.ran || !this.work.still) this.board.show(this.work.dials(), this.work.cards(), traced?.picture, report);
    this.canvas.classList.toggle("blank", blueprint.nodes.length === 0);
    this.canvas.classList.toggle("tracing", traced !== null);
    this.buttons.undo.disabled = !this.work.canUndo;
    this.buttons.redo.disabled = !this.work.canRedo;
    this.buttons.reset.disabled = !this.work.canReset;
    this.buttons.examples.hidden = this.work.examples.length < 2;
    titled(this.buttons.undo, this.phrases.bench.undo(this.work.undoing));
    titled(this.buttons.redo, this.phrases.bench.redo(this.work.redoing));
    const whose = this.work.whose;
    // Told apart by what each means, which no two share: the reader's version of one the page wrote and one they began are both theirs.
    if (this.whose.title !== whose.about) {
      this.whose.dataset["whose"] = whose.is;
      this.whose.textContent = whose.said;
      this.whose.title = whose.about;
    }
    this.showSigns();
    if (keyboard) keyboardKept(this.element, this.canvas);
  }

  /** @param lit what a picture asked how it is worked out stands on, while it is lit: the wires into it, which it stands on, are lit with it */
  private drawWires(lit?: ReadonlySet<string>): void {
    const { kit } = this.setting;
    const paths: SVGElement[] = [];
    for (const { wire, from, to, type } of this.scene.wires) {
      const d = wirePath(from, to);
      const chosen = this.chosenWire?.to.node === wire.to.node && this.chosenWire.to.pin === wire.to.pin;
      const waiting = this.work.evaluation.get(wire.from.node)?.state !== "done";
      paths.push(this.path(d, `wb-wire${chosen ? " chosen" : ""}${waiting ? " idle" : ""}${lit?.has(wire.to.node) ? " lineage" : ""}`, kit.types.get(type)?.colour));
      const hit = this.path(d, "wb-wire-hit");
      hit.dataset["to"] = `${wire.to.node}\u0000${wire.to.pin}`;
      const said = this.carried(wire);
      if (said) hit.append(Object.assign(document.createElementNS(SVG, "title"), { textContent: said }));
      paths.push(hit);
    }
    const gesture = this.gesture;
    if (gesture?.kind === "wire") {
      const fixed = this.scene.pin(gesture.end.node, gesture.end.pin, gesture.end.side);
      if (fixed) paths.push(this.path(gesture.end.side === "output" ? wirePath(fixed, gesture.at) : wirePath(gesture.at, fixed), "wb-wire dragging", kit.types.get(gesture.type)?.colour));
    }
    this.wires.replaceChildren(...paths);
    this.drawPluses();
  }

  /**
   * A ＋ halfway along each wire a step can be put in on — every wire out of
   * the one node chosen, the wire chosen, the wire under the pointer — and
   * none while a hand drags something, or holds a dot, which it would only
   * be in the way of,
   * nor under fingers on a canvas in the page, which scroll the page there
   * and work on the blueprint only on the whole window: a node chosen there
   * by How is this worked out? is shown, not offered to be worked on.
   * Drawn again only where they changed, so that the one a hand is pressing,
   * or the keyboard is on, is still there when it is let go.
   */
  private drawPluses(): void {
    const [chosen = null] = this.selection.size === 1 ? [...this.selection] : [];
    const offered = !this.gesture && !this.held && (this.focus.open || !this.touching());
    const pluses = offered ? plusesOf(this.scene.wires, { chosen, wire: this.chosenWire, pointed: this.pointedWire }, (id) => this.work.followable(id)) : [];
    const drawn = pluses.map(({ wire, at }) => ({ wire, at, said: this.plusSaid(wire.from) }));
    const key = JSON.stringify(drawn);
    if (key === this.plusesDrawn) return;
    this.plusesDrawn = key;
    this.pluses.replaceChildren(
      ...drawn.map(({ wire, at, said }) => {
        const plus = el("button", { type: "button", class: "wb-plus", title: said, "aria-label": said, "data-to": `${wire.to.node}\u0000${wire.to.pin}` }, "＋");
        // Where it stands is the blueprint's, and the stylesheet puts it on the canvas through the camera: so a pan or a zoom moves it with its wire, drawing nothing again.
        plus.style.setProperty("--at-x", String(at.x));
        plus.style.setProperty("--at-y", String(at.y));
        plus.addEventListener("click", (event) => {
          // A finger, which hovers over nothing, taps a wire to choose it, and the ＋ is drawn under it before it lifts: the
          // click that ends the tap is the wire's. A click with no pointer, Enter or the space bar on the ＋, is the ＋'s.
          if (event.detail > 0 && this.pressedOn !== plus) return;
          this.plusPressed(wire, at);
        });
        return plus;
      }),
    );
  }

  /** What a ＋ on a wire out of an output puts in: a node after the node it leaves, through that output where the node gives more than one. */
  private plusSaid(from: PinRef): string {
    const outputs = this.scene.nodes.find((standing) => standing.id === from.node)?.shape.outputs.size ?? 0;
    return this.phrases.bench.plus(this.scene.title(from.node), outputs > 1 ? (this.scene.declared(from.node, from.pin, "output")?.label ?? from.pin) : undefined);
  }

  /** A ＋ on a wire pressed: the menu of what takes what the wire carries, where the ＋ stands, and what is taken put in after the node the wire leaves, through that output, as what comes next is. */
  private plusPressed(wire: Wire, at: Point): void {
    const type = this.scene.declared(wire.from.node, wire.from.pin, "output")?.type ?? "value";
    this.openMenu(at, { type, side: "output" }, { ...wire.from, side: "output" }, null, wire.from);
  }

  /** The wire under a hand's pointer, which a ＋ stands on at once; or none, a moment after the pointer left it, unless it came back, or reached the ＋. */
  private pointAtWire(wire: Wire | null): void {
    clearTimeout(this.pointedLeft);
    this.pointedLeft = undefined;
    if (wire) {
      this.pointedWire = wire;
      this.drawPluses();
    } else if (this.pointedWire)
      this.pointedLeft = setTimeout(() => {
        this.pointedWire = null;
        this.drawPluses();
      }, PLUS_STAYS);
  }

  /**
   * What could come after the one node chosen, read off what it gave, or,
   * while its data is on its way, that it is coming; and
   * Rename and Take out, but not under fingers on a canvas in the page,
   * which scroll the page there and work on the blueprint only on the whole
   * window: a node chosen there from the board is shown, not offered to be
   * renamed or taken out.
   */
  private offerNext(): void {
    const [chosen] = this.selection.size === 1 ? [...this.selection] : [];
    const offered = chosen ? this.work.nextFor(chosen).map((offer) => ({ label: this.offerSaid(chosen, offer), kind: this.setting.kit.kinds.get(offer.kind)?.title ?? offer.kind })) : [];
    const coming = chosen && offered.length === 0 ? this.work.nextComing(chosen) : undefined;
    this.next.show(chosen ? { id: chosen, title: this.scene.title(chosen), ...(coming !== undefined && { coming: this.scene.title(coming) }) } : null, offered, this.focus.open || !this.touching());
  }

  /** A next step taken, written as offered: put in after the node it follows, a column to its right, and chosen — so what could come after it is offered in turn. */
  private follow(id: string, label: string): void {
    const offer = this.work.nextFor(id).find((each) => this.offerSaid(id, each) === label);
    const put = offer && this.work.follow(id, offer, this.stood);
    if (put) this.stepPut(put, id, offer.also ? [offer.also.from.node] : []);
  }

  /** Where a step put in stands on the canvas: a column to the right of what it follows, room made for it there where it goes into the chain. */
  private readonly stood: StepPlaced = (blueprint, step) => placedAfter(blueprint, this.setting.kit, step);

  /**
   * A step put in after a node, chosen and brought into view, with whatever
   * reads it now, and said, by the title it stands under, where the review
   * found it called Keep some years, as it was offered, over a node titled
   * Keep rows: put into the chain, the nodes that read it now, which may
   * have moved a column on to make room for it, out of sight; set beside,
   * what it is wired from, and, beside a chain it would have changed, that
   * nothing reads it, where a ＋ on a wire of that chain had asked for it.
   */
  private stepPut(put: Put, after: string, alsoFrom: readonly string[]): void {
    this.choose([put.added]);
    this.reveal([put.added, ...put.readers]);
    const title = (id: string) => this.scene.title(id);
    this.work.tell(
      put.readers.length > 0
        ? this.phrases.putAfter(title(put.added), title(after), put.readers.map(title))
        : put.asBefore.length > 0
          ? this.phrases.setBeside(title(put.added), title(after), put.asBefore.map(title), alsoFrom.map(title))
          : this.phrases.added(title(put.added), [after, ...alsoFrom].map(title)),
    );
  }

  /** What an offer under the canvas is called: as it is made, but a number put on the board of its own in the words of the bench. */
  private offerSaid(id: string, offer: { readonly label: string; readonly kind: string; readonly from: string }): string {
    return offer.kind === "readout" ? this.phrases.next.shown(this.scene.declared(id, offer.from, "output")?.label ?? offer.from) : offer.label;
  }

  /** What a wire carries, in words, for whoever points at it — and, where the input takes it as something else, as what: a graph read as a table. */
  private carried(wire: Wire): string | null {
    const { kit } = this.setting;
    const result = this.work.evaluation.get(wire.from.node);
    if (result?.state !== "done" || !(wire.from.pin in result.outputs)) return null;
    const out = this.scene.declared(wire.from.node, wire.from.pin, "output")?.type ?? "value";
    const into = this.scene.declared(wire.to.node, wire.to.pin, "input")?.type;
    const type = kit.types.get(out);
    return this.phrases.carries(type?.label ?? out, type ? type.describe(result.outputs[wire.from.pin]) : "", into && into !== out ? (kit.types.get(into)?.label ?? into) : undefined);
  }

  /** What one output of a node gives, beside it: what it is in words, its first rows, and what its columns are. */
  private peek(id: string, pin: string, anchor: Element): void {
    const look = this.lookAt(id, pin);
    if (!look) return;
    this.peeked?.peek.close();
    this.peeked = { id, pin, peek: openPeek(this.canvas, look.title, look.html, anchor) };
  }

  /** A look at one output of a node, as the last run left it; none where the node, or the output, is not there. */
  private lookAt(id: string, pin: string): { readonly title: string; readonly html: string } | null {
    const { kit } = this.setting;
    const node = this.work.now.nodes.find((each) => each.id === id);
    const output = this.scene.declared(id, pin, "output");
    if (!node || !output) return null;
    const result = this.work.evaluation.get(id);
    const said = () => footSaid(result, node.kind, this.phrases, result?.state === "blocked" ? this.scene.title(result.by) : undefined).said;
    const html = result?.state === "done" && pin in result.outputs ? peekOf(result.outputs[pin], output.type, kit).html : tag("p", {}, said() || "It has not run yet.").html;
    return { title: this.phrases.gives(this.scene.title(id), output.label), html };
  }

  private path(d: string, className: string, colour?: string): SVGElement {
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", d);
    path.setAttribute("class", className);
    if (colour) path.style.setProperty("--pin", `var(${colour})`);
    return path;
  }

  private applyCamera(): void {
    const { x, y, zoom } = this.camera;
    this.world.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
    this.canvas.style.setProperty("--wb-x", `${x}px`);
    this.canvas.style.setProperty("--wb-y", `${y}px`);
    this.canvas.style.setProperty("--wb-zoom", String(zoom));
  }

  /** Nearer, or further, about the middle of the view, which stays where it is: further than Fit looks from too, if the reader asks. */
  private zoomBy(factor: number): void {
    const { width, height } = this.canvas.getBoundingClientRect();
    this.camera.zoomAt(width / 2, height / 2, factor);
    this.applyCamera();
  }

  private fit(): void {
    const box = this.canvas.getBoundingClientRect();
    const fitting = this.fitting();
    if (fitting) this.camera.fit(fitting, box);
    if (box.width > 0 && box.height > 0) this.room = { width: box.width, height: box.height };
    this.applyCamera();
  }

  /**
   * What Fit looks at: the whole blueprint, from no further than its titles
   * can be read, and what is chosen in it, where the whole cannot be seen so
   * near. In the page too, where a canvas fitted whole on a phone drew its
   * titles three pixels tall, and a browser zoomed in, which makes the canvas
   * narrower in its pixels, only made the fit look from further.
   */
  private fitting(): Fitting | null {
    const { bounds } = sceneOf(this.work.now, this.setting.kit);
    if (!bounds) return null;
    // +, − and Fit stand over the canvas's right edge, where a blueprint fitted whole would stand under them, caption and foot.
    const zoom = this.zoomGroup.getBoundingClientRect();
    const aside = zoom.width > 0 ? Math.max(0, this.canvas.getBoundingClientRect().right - zoom.left) : 0;
    return { bounds, least: LEGIBLE, chosen: this.scene.around(this.selection), aside };
  }

  /** The canvas another size: the view fits again if it looked as Fit left it, or keeps what was in its middle there. A canvas with no size, out of sight, changes nothing. */
  private roomChanged(): void {
    const box = this.canvas.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return;
    const from = this.room;
    if (!from) return this.fit();
    if (from.width === box.width && from.height === box.height) return;
    this.room = { width: box.width, height: box.height };
    this.camera.resized(from, this.room, this.fitting());
    this.applyCamera();
  }

  /** Given the whole window, or given it back: the way out shown, or the way in, what was opened there put away, the ＋s, Rename and Take out offered as the hands there may use them, how to begin said as the hands there do it, and the board told, under the canvas there. */
  private focusChanged(): void {
    const { open } = this.focus;
    if (!open) this.putAway();
    this.board.onTheWholeWindow(open);
    this.drawPluses();
    if (!this.gesture) this.offerNext();
    this.buttons.back.hidden = !open;
    this.buttons.new.hidden = !open;
    this.buttons.full.hidden = open;
    this.buttons.browserFull.hidden = !open || !this.focus.browserFullOffered;
    this.buttons.browserFull.setAttribute("aria-pressed", String(this.focus.browserFull));
    this.showSigns();
  }

  /** The line along the top of the canvas: what a hand is in the middle of, a menu or a question open, a dot held, or what was just done or refused, or what can be done with a wire chosen, or how to begin. */
  private showSigns(): void {
    this.signs.show({ told: this.work.notice, guide: this.menuSaid ?? this.held?.said ?? null, chosen: this.wireChosenSaid(), fingers: this.touching(), focused: this.focus.open }, this.work.tellings);
  }

  /** What can be done with the wire chosen: the ＋ on it among the rest, where one stands, as it does on every wire but a dial's. */
  private wireChosenSaid(): string | null {
    if (!this.chosenWire) return null;
    return this.work.followable(this.chosenWire.from.node) ? this.phrases.wireChosen : this.phrases.dialWireChosen;
  }

  /** A pin, as a person names it: its label, and the node it is on, as the canvas shows them. */
  private pinSaid(node: string, pin: string, side: "input" | "output"): string {
    return this.phrases.pinOf(this.scene.declared(node, pin, side)?.label ?? pin, this.scene.title(node));
  }

  // ---- what hands do to the blueprint

  /** A value written on an input, by the blueprint open here, which writes too what the node's kind writes again because of it, and says so. */
  private write(id: string, pin: string, value: Literal | undefined, done: boolean): void {
    this.preview = null;
    this.work.write(id, pin, value, done);
  }

  /** An input put on the board: a dial wired into it, standing to its left, holding what the input holds now. */
  private promote(id: string, pin: string): void {
    const { kit } = this.setting;
    const node = this.work.now.nodes.find((each) => each.id === id);
    const kind = node && kit.kinds.get(node.kind);
    const input = kind?.inputs.find((each) => each.name === pin);
    if (!node || !input) return;
    // Beside the input it turns, its wire level with it, moved off any node it would stand on.
    const dial = this.work.promote(id, pin, spotFor(this.scene, { before: { node: id, pin }, out: "value" }, nodeShapeOf(kit.kinds.get("dial"))));
    if (dial === null) return;
    this.choose([dial]);
    this.reveal([dial, id]);
    this.work.tell(this.phrases.dialled(input.label || pin));
  }

  private tidy(): void {
    this.edit(tidyBlueprint(this.work.now, this.setting.kit), this.phrases.edit.tidy);
    this.fit();
  }

  /** Delete, or Backspace: the nodes chosen taken out, or else the wire chosen taken away. */
  private remove(): void {
    if (this.selection.size > 0) this.takeOut([...this.selection]);
    else if (this.chosenWire) {
      const { to } = this.chosenWire;
      this.chosenWire = null;
      this.unwire(to);
    }
  }

  /**
   * Some nodes taken out, by Delete or by Take out under the canvas, each
   * where it stood in a chain, the chain joined again, and with them the
   * dials that turned nothing else, as one edit; and said: which reads what
   * now in its place, or, where none stood in one, that they went with their
   * wires, and which dials went too.
   */
  private takeOut(ids: readonly string[]): void {
    this.preview = null;
    // Named as the blueprint stood before: what goes is not there to be named once it has gone.
    const scene = this.scene;
    const title = (id: string) => scene.title(id);
    const gone = ids.map(title);
    const { joined, dials } = this.work.takeOut(ids);
    this.work.tell(
      joined.length > 0
        ? this.phrases.takenOut(gone, joined.map(({ from, readers }) => ({ from: title(from), readers: readers.map(title) })), dials.map(title))
        : this.phrases.takenAway(gone, dials.map(title)),
    );
  }

  /**
   * The wire into an input taken away, or every wire out of an output, and
   * said, so that what Undo would bring back is known; where there is none,
   * nothing is done, and nothing is kept for undoing, where a step that
   * changed nothing took one Undo to get past.
   */
  private unwire(pin: PinRef, side: "input" | "output" = "input"): void {
    const now = this.work.now;
    const next = withoutWires(now, pin, side);
    const gone = now.wires.length - next.wires.length;
    if (gone === 0) return;
    const named = this.pinSaid(pin.node, pin.pin, side);
    this.edit(next);
    this.work.tell(side === "input" ? this.phrases.unwired(named) : this.phrases.unwiredOut(named, gone));
  }

  private duplicate(): void {
    if (this.selection.size === 0) return;
    const { blueprint, ids } = duplicated(this.work.now, [...this.selection], 30);
    this.choose(ids);
    this.edit(blueprint);
  }

  /**
   * The node a dial or a picture of the board comes from, or the step that
   * holds a picture back, lit on the canvas while it is pointed at, and said
   * beside what was done: the step as the one that holds the picture back,
   * which does not come from it, whatever kind it is, one not known too.
   */
  private point(id: string | null, holds?: string): void {
    this.lightPointed(id);
    const node = id ? this.work.now.nodes.find((each) => each.id === id) : undefined;
    if (node && holds !== undefined) return this.signs.point(this.phrases.holdsBack(this.scene.title(node.id), this.scene.title(holds)));
    const kind = node && this.setting.kit.kinds.get(node.kind);
    if (!node || !kind) return this.signs.point(null);
    const into = this.work.now.wires.filter((wire) => wire.from.node === node.id).map((wire) => this.pinSaid(wire.to.node, wire.to.pin, "input"));
    this.signs.point(kind.role === "dial" ? this.phrases.turns(node.title ?? this.phrases.bench.thisDial, into) : this.phrases.comesFrom(node.title ?? kind.title, kind.title));
  }

  /**
   * The way to how a picture is worked out pointed at: what pressing it
   * would choose lit, and said as pressing it says it, so that what is
   * pointed at and what was done never seem to disagree — another node, the
   * trend for a number, by its title; a picture's own, which draws it, as
   * pointing at the picture says it.
   */
  private pointHow(picture: string): void {
    const by = workedOutBy(this.work.now, this.setting.kit, picture);
    if (by === null || by === picture) return this.point(picture);
    this.lightPointed(by);
    this.signs.point(this.phrases.worksOut(this.scene.title(picture), this.scene.title(by)));
  }

  /** The node pointed at from the board, lit on the canvas while it is; none, to light none. */
  private lightPointed(id: string | null): void {
    for (const [each, view] of this.views) view.element.classList.toggle("pointed", each === id);
  }

  /**
   * A node chosen and brought into the middle of the view, from where its
   * title can be read, and the canvas into the window, where it may stand a
   * screen above the board: where the board takes a reader. Without a glide
   * for a reader who asked for less motion.
   */
  private bringIn(id: string): boolean {
    const box = this.scene.around([id]);
    if (!box) return false;
    this.choose([id]);
    this.camera.lookAt(box, this.canvas.getBoundingClientRect(), LEGIBLE);
    this.applyCamera();
    this.canvas.scrollIntoView?.({ block: "nearest", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    return true;
  }

  /** The step that holds a picture of the board back, which the board takes a reader to. */
  private find(id: string): void {
    if (this.bringIn(id)) this.render();
  }

  /**
   * How a picture of the board is worked out, asked under it: the node that
   * works it out chosen and brought in, and what the picture stands on lit
   * while the rest stands back, for as long as that node is the one chosen
   * — and said. The keyboard stays on the button, where the reader asked,
   * under the picture.
   */
  private trace(picture: string): void {
    const by = workedOutBy(this.work.now, this.setting.kit, picture);
    // Handed nothing to show: its own node, to be given it, with nothing to light.
    if (by === null) {
      if (this.bringIn(picture)) this.work.tell(this.phrases.nothingWorksOut(this.scene.title(picture)));
      return;
    }
    if (!this.bringIn(by)) return;
    this.traced = { picture, by, said: this.phrases.workedOut(this.scene.title(picture), by === picture ? null : this.scene.title(by)) };
    this.work.tell(this.traced.said);
  }

  /**
   * What the picture asked how it is worked out stands on, while the node
   * that works it out is the one chosen and no wire is being drawn. Once it
   * is not, the question is let go of, and what was said of it with it, if
   * the line still says it: choosing that node again by hand does not ask
   * it again.
   */
  private tracing(): { readonly picture: string; readonly lit: ReadonlySet<string> } | null {
    const { traced } = this;
    const lit = traced && this.selection.size === 1 && this.selection.has(traced.by) && this.gesture?.kind !== "wire" ? lineageOf(this.blueprint, traced.picture) : null;
    if (!traced || !lit || lit.size === 0) {
      if (traced) this.work.stopSaying(traced.said);
      this.traced = null;
      return null;
    }
    return { picture: traced.picture, lit };
  }

  /**
   * The menu of kinds, where asked: chosen, the node stands there, or as near as there is room, wired to the wire being dragged if one was.
   * @param on the output a ＋ on a wire out of it asked for it after: what is taken is put in after that, as what comes next is
   */
  private openMenu(at: { x: number; y: number } | null, dragged: Dragged | undefined, end?: PinFound, detached?: Wire | null, on?: PinRef): void {
    this.closeMenu?.();
    this.letGo();
    const box = this.canvas.getBoundingClientRect();
    /** Where it stands, inside the part of the canvas a reader sees, and where what is taken from it stands: where it was asked for, or, from ＋ Node, in the middle of that part, a quarter of the way down. */
    const placed = () => {
      const seen = seenRoomOf(this.canvas);
      const world = at ?? this.camera.toWorld(box.width / 2 - NODE.width / 2, seen.top + (seen.bottom - seen.top) / 4);
      return { world, where: menuPlacement({ left: world.x * this.camera.zoom + this.camera.x, top: world.y * this.camera.zoom + this.camera.y }, box.width, seen) };
    };
    let { world, where } = placed();
    // Asked for where too little of the canvas is seen to open it in, under the window's foot or past its top, as on a page
    // zoomed in: the canvas is brought into view first, as little as it must be, at once, since the menu is placed on it.
    // A panel over it that still leaves too little, as the text leaves none on a phone turned on its side, is put away
    // then: the menu opened under it, past the window's foot, holding the keyboard out of sight.
    if (where.cramped && box.height > 0) {
      this.canvas.scrollIntoView?.({ block: "nearest", behavior: "instant" });
      ({ world, where } = placed());
      if (where.cramped && this.closePanel()) ({ world, where } = placed());
    }
    let taken = false;
    // Asked for by ＋ Node, or the space bar, with one node chosen, or by a ＋ on a wire: what is taken is put in after it, as what comes next is, where something can come after it; a note, about it, beside it.
    const [chosen] = on ? [on.node] : !dragged && this.selection.size === 1 ? [...this.selection] : [];
    const after = chosen !== undefined && (on !== undefined || this.work.followable(chosen)) ? chosen : undefined;
    // Said as the hands at it choose: under fingers the menu, not its search, holds the keyboard, as it opens, below.
    const hands = this.touching() ? "fingers" : "hand";
    this.menuSaid = after ? this.phrases.choosingAfter[hands](this.scene.title(after)) : dragged ? this.phrases.choosingNext[hands] : this.phrases.choosing[hands];
    this.showSigns();
    this.closeMenu = openKindMenu(
      this.canvas,
      this.offeredKit(),
      { left: where.left, top: where.top, ...(box.height > 0 && { height: where.height }), side: where.side },
      dragged,
      (offer) => {
        taken = true;
        const added = this.add(offer, world, { end, after, output: on?.pin, about: chosen });
        // The node added stands on the canvas, chosen: the keyboard goes there, to work on it — into a note's box, since its words are all a note is, as the pen hands it the title. Put away, the menu gave it back where it was.
        const box = offer.kind.role === "note" ? this.canvas.querySelector<HTMLTextAreaElement>(`.wb-node[data-node="${added}"] textarea`) : null;
        (box ?? this.canvas).focus({ preventScroll: true });
      },
      (by) => {
        this.closeMenu = null;
        this.menuSaid = null;
        // A wire pulled off its input and dropped where nothing was chosen is let go: that is how a wire is taken away by hand.
        if (!taken && detached) {
          this.unwire(detached.to);
          this.saidBy = by ?? null;
        } else if (!taken) this.preview = null;
        this.render();
      },
      (kind) => this.seenIn(kind.name),
      this.phrases,
      () => this.setting.told?.("search-none"),
    );
  }

  /** The kit as the menu offers it: asked for each time, since a flag can be switched while the page is open. */
  private offeredKit(): Kit {
    const { kit } = this.setting;
    return { kinds: new Map([...kit.kinds].filter(([, kind]) => this.work.offers(kind))), types: kit.types };
  }

  /** The page's examples a kind of node is found in: where to see it at work. */
  private seenIn(kind: string): readonly string[] {
    if (!this.seen) {
      this.seen = new Map();
      for (const example of this.setting.examples)
        for (const name of new Set(parseBlueprint(example.text, this.setting.kit).blueprint.nodes.map((node) => node.kind))) this.seen.set(name, [...(this.seen.get(name) ?? []), example.title]);
    }
    return this.seen.get(kind) ?? [];
  }

  /**
   * A kind taken from the menu: put in after the node it was asked for
   * after, where it takes something that node gives — through the output a
   * ＋ on a wire out of it asked for, if one did — as a next step is; or
   * its node standing where nothing else does — beside what feeds it, or what
   * it feeds, the end of the wire dragged there where it was let go; a note,
   * under the node chosen when it was asked for, which it is about, and
   * right after it in the blueprint's order, so that the board, and the
   * text, have it beside it; or where the menu was asked for — wired to that
   * wire, if one was dragged, and chosen. What was added.
   */
  private add(offer: Offer, at: { x: number; y: number }, { end, after, output, about }: { readonly end?: PinFound | undefined; readonly after?: string | undefined; readonly output?: string | undefined; readonly about?: string | undefined } = {}): string {
    if (after !== undefined) {
      const put = this.work.putAfter(after, offer.kind.name, this.stood, output);
      if (put) {
        this.stepPut(put, after, []);
        return put.added;
      }
    }
    const now = this.work.now;
    const id = freshId(now, offer.kind.name);
    const beside = offer.kind.role === "note" && !end ? about : undefined;
    const placing: Placing = end && offer.pin ? (end.side === "output" ? { after: [end], into: offer.pin, at } : { before: end, out: offer.pin, at }) : beside !== undefined ? { below: beside, at } : { at };
    const node: PlacedNode = { id, kind: offer.kind.name, ...spotFor(this.scene, placing, nodeShapeOf(offer.kind)), values: {} };
    let next = withNode(now, node, beside);
    if (end && offer.pin) next = withWire(next, end.side === "output" ? { from: { node: end.node, pin: end.pin }, to: { node: id, pin: offer.pin } } : { from: { node: id, pin: offer.pin }, to: { node: end.node, pin: end.pin } });
    const wired = end && offer.pin ? end : undefined;
    const said = this.phrases.added(offer.kind.title, wired?.side === "output" ? [this.scene.title(wired.node)] : [], wired?.side === "input" ? this.pinSaid(wired.node, wired.pin, "input") : undefined);
    this.choose([id]);
    this.edit(next);
    this.reveal([id]);
    this.work.tell(said);
    return id;
  }

  /** Some nodes brought into view, the canvas moved no more than it has to: a node added out of sight is a node not added, for whoever is looking. In view is in the part of the canvas a reader sees, clear of the line held over its top and of whatever the page or the whole window has scrolled it under. */
  private reveal(ids: readonly string[]): void {
    const box = this.scene.around(ids);
    if (!box) return;
    this.camera.reveal(box, this.canvas.getBoundingClientRect(), seenRoomOf(this.canvas));
    this.applyCamera();
  }

  /** The blueprint as text, to read, copy or write; pressed again, put away. */
  private toggleText(): void {
    this.togglePanel("text", (closed) =>
      openTextPanel(
        this.underBar,
        { text: this.work.text(), draft: this.work.draft, kit: this.setting.kit, chosen: [...this.selection] },
        {
          applied: (text) => {
            this.preview = null;
            const anew = this.work.rewrite(text, (blueprint, unplaced) => placedAnew(blueprint, this.setting.kit, unplaced, this.stood));
            // A blueprint written whole anew is looked at whole; otherwise only what is new is brought into view, and whoever is looking keeps what they were looking at.
            if (anew.length === this.work.now.nodes.length) this.fit();
            else this.reveal(anew);
          },
          kept: (draft) => this.work.keep(draft),
        },
        closed,
        this.phrases,
      ),
    );
    if (this.panels.kind === "text") this.setting.told?.("text");
  }

  /** A panel opened over the bench in place of any other, or, its own button pressed again, put away: however it closes, the bench knows it has, and its button says whether it is open. */
  private togglePanel(kind: PanelKind, show: (closed: () => void) => () => void): void {
    const button = this.buttons[kind];
    // The button that opens it takes the keyboard first, for the panel to give it back there once it closes: a press gave it
    // none in Safari or on a phone, and Escape in the text left it on the page's body, where the site's prompt takes a letter.
    if (this.panels.kind !== kind) button.focus({ preventScroll: true });
    this.panels.toggle(kind, show, (open) => button.setAttribute("aria-expanded", String(open)));
  }

  private async share(): Promise<void> {
    const link = this.work.link();
    try {
      await this.setting.copy(link);
      this.work.tell(this.phrases.linkCopied);
    } catch {
      this.work.tell(link);
    }
  }

  /** The page's blueprints, and those the reader began, to open any of them here, and to rename or throw away one of the reader's; pressed again, put away. */
  private toggleExamples(): void {
    const { work } = this;
    this.togglePanel("examples", (closed) =>
      openExamples(this.underBar, work.examples, work.example, (example) => this.open(example), closed, (example) => work.mine(example), {
        isYours: (example) => work.isYours(example),
        rename: (example, title) => this.rename(example, title),
        throwAway: (example) => this.throwAway(example),
      }),
    );
  }

  /** Where the data of a new blueprint of the reader's own comes from, asked; pressed again, put away. */
  private toggleNew(): void {
    const sources = this.work.sources().map((kind) => ({ kind: kind.name, title: kind.title, summary: kind.summary, shelf: kind.shelf }));
    this.togglePanel("new", (closed) => openNew(this.underBar, sources, (kind) => this.begin(kind), closed));
  }

  /**
   * A blueprint of the reader's own, begun from the source chosen, and open
   * here: the source chosen, so that what could come after it is offered
   * under the canvas, and the whole of it in view once its picture is in,
   * standing a column to the right of the source.
   */
  private begin(kind: string): void {
    this.forgetHand();
    this.work.begin(kind);
    this.tellAbout();
    this.focus.relabel();
    this.choose(this.work.now.nodes.map((node) => node.id));
    this.fit();
    this.render();
  }

  /**
   * The first picture a blueprint of the reader's own was given, drawn: the
   * whole blueprint looked at, the picture beside its source, and, on the
   * whole window, where the board stands under a canvas as tall as the
   * window lets it be, the picture brought into view, so that the answer
   * New promised is seen at once, on a phone too. In the page, which offers
   * no New, a picture comes only to one opened or loaded again, maybe while
   * the reader reads on: the page is theirs to scroll.
   */
  private pictured(picture: string): void {
    this.fit();
    if (this.focus.open) this.board.reveal(picture);
  }

  /** A blueprint of the reader's own called something else: said over the canvas, and in the window's title, at once. */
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
    if (open) this.forgetHand();
    this.work.throwAway(example);
    // Said again with one fewer to leaf through.
    this.tellAbout();
    if (!open) return;
    this.focus.relabel();
    this.fit();
  }

  /** What the hands do, said where the hands are; pressed again, put away. */
  private toggleHelp(): void {
    this.togglePanel("help", (closed) => openHelp(this.underBar, { label: "How to use it", lines: this.phrases.help, keys: this.phrases.keys }, closed));
  }

  private touching(): boolean {
    return window.matchMedia?.("(pointer: coarse)").matches ?? false;
  }

  // ---- hands on the canvas

  private listen(): void {
    const canvas = this.canvas;
    canvas.addEventListener("pointerdown", (event) => {
      this.pressedOn = event.target;
      this.pressedByFinger = event.pointerType === "touch";
      this.pressed(event);
    });
    canvas.addEventListener("pointermove", (event) => this.moved(event));
    canvas.addEventListener("pointerup", (event) => this.released(event));
    canvas.addEventListener("pointercancel", (event) => {
      this.pinches.delete(event.pointerId);
      this.dropGesture();
      this.render();
    });
    // A double-click, or a finger's double tap, comes nearer where it lands, as on a map. It opened the menu of what to add,
    // whose search took the keyboard, and a phone's rose over the canvas: the menu opens from ＋ Node, and a right click,
    // which a finger held down says too, opens none. Heard first, so that a finger's on a title comes nearer and renames nothing.
    canvas.addEventListener(
      "dblclick",
      (event) => {
        // A press on the canvas takes the pointer, and a browser then says the double-click to the canvas, not to what was pressed: that says where it was.
        const captured = event.target === canvas;
        const on = captured ? (this.pressedOn ?? canvas) : event.target;
        const element = on instanceof Element ? on : null;
        if (element?.closest(PRESSED_APART)) return;
        if (element?.closest(".wb-title") && !this.pressedByFinger) {
          // On a title, it is the node's, which heard nothing of it, the canvas having taken the pointer.
          if (captured) this.views.get(element.closest<HTMLElement>(".wb-node")?.dataset["node"] ?? "")?.rename();
          return;
        }
        event.stopPropagation();
        const box = canvas.getBoundingClientRect();
        this.camera.zoomAt(event.clientX - box.left, event.clientY - box.top, STEP);
        this.applyCamera();
      },
      { capture: true },
    );
    // A train of turns of the wheel belongs where it began: on the whole window, one that began over the board scrolls the
    // window, and goes on scrolling it when the canvas slides under the pointer, rather than flinging the blueprint away.
    this.element.addEventListener(
      "wheel",
      (event) => {
        if (event.timeStamp - this.wheeling.at > WHEEL_TRAIN) this.wheeling.onCanvas = canvas.contains(event.target as Node);
        this.wheeling.at = event.timeStamp;
      },
      { capture: true, passive: true },
    );
    canvas.addEventListener(
      "wheel",
      (event) => {
        // A menu, or anything else that scrolls inside the canvas, scrolls itself.
        if ((event.target as Element).closest(".wb-menu") || !this.wheeling.onCanvas) return;
        const box = canvas.getBoundingClientRect();
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault();
          this.camera.zoomAt(event.clientX - box.left, event.clientY - box.top, Math.exp(-event.deltaY / 300));
        } else if (this.focus.open) {
          event.preventDefault();
          this.camera.panBy(-event.deltaX, -event.deltaY);
        } else return;
        this.applyCamera();
      },
      { passive: false },
    );
    canvas.addEventListener("pointerover", (event) => {
      if (!this.gesture) this.hovered(event.target, event.pointerType !== "touch");
    });
    canvas.addEventListener("pointerleave", () => {
      this.pointAtWire(null);
      if (!this.gesture) this.signs.point(null);
    });
    // The canvas never scrolls, though the browser scrolls it to bring a node the keyboard reached into view: the camera
    // moves there instead, since a hand's press is read through the camera, and would land that far from what it pressed.
    canvas.addEventListener("scroll", () => {
      this.camera.panBy(-canvas.scrollLeft, -canvas.scrollTop);
      canvas.scrollLeft = 0;
      canvas.scrollTop = 0;
      this.applyCamera();
    });
    // Heard anywhere on the bench, not only on the canvas: a press on a button of its bar leaves the keyboard there.
    this.element.addEventListener("keydown", (event) => this.keyed(event));
  }

  private pointOf(event: MouseEvent): { x: number; y: number } {
    const box = this.canvas.getBoundingClientRect();
    return this.camera.toWorld(event.clientX - box.left, event.clientY - box.top);
  }

  private pressed(event: PointerEvent): void {
    const target = event.target as Element;
    // While a dot is held, a box is pressed whole: a field on it, or a name, is a press on the box, which the stylesheet keeps from opening.
    const box = this.held ? target.closest<HTMLElement>(".wb-node") : null;
    if (!box && target.closest(PRESSED_APART)) return;
    // On a phone, the page scrolls over a canvas in the page; the blueprint is worked on on the whole window.
    if (event.pointerType === "touch" && !this.focus.open) return;
    if (event.pointerType === "touch") {
      this.pinches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (this.pinches.size === 2) {
        this.gesture = null;
        this.preview = null;
        return;
      }
    }
    if (event.button !== 0) return;
    this.closeMenu?.();
    const at = this.pointOf(event);
    if (this.held) {
      // A dot stands half outside its box, and lit, it is what a hand aims at: a press beside one is a press on its box.
      const beside = box ? null : pinAt(this.scene, at, this.reachOf(event), (pin) => this.dotDrawn(pin));
      this.gesture = { kind: "aim", x: event.clientX, y: event.clientY, from: { x: this.camera.x, y: this.camera.y }, moved: false, on: box?.dataset["node"] ?? beside?.node ?? null };
      this.canvas.setPointerCapture?.(event.pointerId);
      this.canvas.focus({ preventScroll: true });
      return;
    }
    // What was said of the last thing done is said until the next: a press begins it, unless it was said putting the menu away.
    // Not one with a dot held, which says what it did, if it lands, or lets go, doing nothing, and what the press before did is said whole.
    if (this.work.notice && event !== this.saidBy) this.work.tell("");
    // Under fingers an output's dot is taken by a tap a fingertip from it, the nearest: it is drawn a few pixels across. Only an
    // output's, which a tap holds: a box's inputs stand a row apart along its edge, and its rows are the box's to drag and to choose by.
    const reached = event.pointerType === "touch" ? pinAt(this.scene, at, FINGERTIP / this.camera.zoom, (pin) => pin.side === "output") : null;
    const pin = target.closest<HTMLElement>(".wb-pin");
    const nodeElement = target.closest<HTMLElement>(".wb-node");
    const hit = target.closest<SVGElement>(".wb-wire-hit");
    this.chosenWire = null;
    if (reached) {
      this.grabPin(event, reached, at);
    } else if (pin && nodeElement?.dataset["node"]) {
      this.grabPin(event, { node: nodeElement.dataset["node"], pin: pin.dataset["pin"] ?? "", side: pin.dataset["side"] === "input" ? "input" : "output" }, at);
    } else if (nodeElement?.dataset["node"]) {
      const id = nodeElement.dataset["node"];
      if (event.shiftKey && this.selection.has(id)) this.selection.delete(id);
      else if (event.shiftKey) this.selection.add(id);
      else if (!this.selection.has(id)) this.selection = new Set([id]);
      this.gesture = { kind: "move", ids: [...this.selection], from: at, before: this.work.now, moved: false };
    } else if (hit?.dataset["to"]) {
      const [node = "", pinName = ""] = hit.dataset["to"].split("\u0000");
      this.chosenWire = this.work.now.wires.find((wire) => wire.to.node === node && wire.to.pin === pinName) ?? null;
      this.selection.clear();
    } else if (event.shiftKey) {
      this.gesture = { kind: "marquee", from: at, at, base: new Set(this.selection) };
    } else {
      this.gesture = { kind: "pan", x: event.clientX, y: event.clientY, from: { x: this.camera.x, y: this.camera.y }, moved: false };
    }
    this.canvas.setPointerCapture?.(event.pointerId);
    this.canvas.focus({ preventScroll: true });
    this.render();
  }

  /** A wire taken by one end: out of an output, a new wire; off a wired input, the wire there, to be dropped elsewhere or let go. */
  private grabPin(event: PointerEvent, end: PinFound, at: { x: number; y: number }): void {
    const now = this.work.now;
    const typeOf = (found: PinFound) => this.scene.declared(found.node, found.pin, found.side)?.type ?? "value";
    if (event.altKey) {
      this.unwire({ node: end.node, pin: end.pin }, end.side);
      return;
    }
    const existing = end.side === "input" ? now.wires.find((wire) => wire.to.node === end.node && wire.to.pin === end.pin) : undefined;
    const pressed = { pressed: end, x: event.clientX, y: event.clientY, moved: false };
    if (existing) {
      const from: PinFound = { node: existing.from.node, pin: existing.from.pin, side: "output" };
      this.preview = withoutWires(now, existing.to, "input");
      this.gesture = { kind: "wire", end: from, type: typeOf(from), at, detached: existing, before: now, ...pressed };
    } else this.gesture = { kind: "wire", end, type: typeOf(end), at, detached: null, before: now, ...pressed };
    this.markFits(this.gesture.end);
  }

  /** Every pin the wire being dragged could go into, lit, and the rest dimmed, as Unreal does: what fits where, seen before it is tried. */
  private markFits(end: PinFound): void {
    const { kit } = this.setting;
    const blueprint = this.blueprint;
    this.canvas.classList.add("wiring");
    for (const [id, view] of this.views)
      for (const pin of view.element.querySelectorAll<HTMLElement>(".wb-pin")) {
        const name = pin.dataset["pin"] ?? "";
        const side = pin.dataset["side"];
        const wire = end.side === "output" && side === "input" ? { from: { node: end.node, pin: end.pin }, to: { node: id, pin: name } } : end.side === "input" && side === "output" ? { from: { node: id, pin: name }, to: { node: end.node, pin: end.pin } } : null;
        pin.classList.toggle("fits", wire !== null && wireRefused(blueprint, kit, wire) === null);
        // Held on its own side: a filter's table goes in and comes out under the same name.
        pin.classList.toggle("held", id === end.node && name === end.pin && side === end.side);
      }
  }

  private clearFits(): void {
    this.canvas.classList.remove("wiring");
    for (const pin of this.canvas.querySelectorAll(".wb-pin.fits, .wb-pin.held")) pin.classList.remove("fits", "held");
  }

  private moved(event: PointerEvent): void {
    if (this.pinches.has(event.pointerId)) {
      const before = [...this.pinches.values()];
      this.pinches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const after = [...this.pinches.values()];
      const [a, b, c, d] = [before[0], before[1], after[0], after[1]];
      if (before.length === 2 && a && b && c && d) {
        const box = this.canvas.getBoundingClientRect();
        const onCanvas = (point: { x: number; y: number }) => ({ x: point.x - box.left, y: point.y - box.top });
        this.camera.pinch([onCanvas(a), onCanvas(b)], [onCanvas(c), onCanvas(d)]);
        this.applyCamera();
        return;
      }
    }
    const gesture = this.gesture;
    if (!gesture) return;
    const at = this.pointOf(event);
    if (gesture.kind === "pan" || gesture.kind === "aim") {
      gesture.moved ||= Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > (gesture.kind === "aim" ? this.stillOf(event) : 3);
      this.camera.moveTo(gesture.from.x + event.clientX - gesture.x, gesture.from.y + event.clientY - gesture.y);
      this.applyCamera();
    } else if (gesture.kind === "move") {
      const [dx, dy] = [Math.round(at.x - gesture.from.x), Math.round(at.y - gesture.from.y)];
      gesture.moved ||= Math.abs(dx) + Math.abs(dy) > 2;
      if (gesture.moved) {
        this.preview = movedBy(gesture.before, gesture.ids, dx, dy);
        this.render();
      }
    } else if (gesture.kind === "wire") {
      gesture.at = at;
      gesture.moved ||= Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > this.stillOf(event);
      const target = pinAt(this.scene, at, this.reachOf(event));
      const wire = target && this.wireBetween(gesture.end, target);
      const refused = wire && refusedSaid(this.blueprint, this.setting.kit, wire, this.phrases);
      this.signs.point(!wire ? this.phrases.letGo : refused ? this.phrases.notHere(refused) : this.phrases.letGoInto(this.pinSaid(wire.to.node, wire.to.pin, "input")));
      this.drawWires();
    } else {
      gesture.at = at;
      const [left, top] = [Math.min(gesture.from.x, at.x), Math.min(gesture.from.y, at.y)];
      const [right, bottom] = [Math.max(gesture.from.x, at.x), Math.max(gesture.from.y, at.y)];
      this.selection = new Set([...gesture.base, ...this.scene.within({ x: left, y: top, width: right - left, height: bottom - top })]);
      Object.assign(this.marquee.style, { left: `${left * this.camera.zoom + this.camera.x}px`, top: `${top * this.camera.zoom + this.camera.y}px`, width: `${(right - left) * this.camera.zoom}px`, height: `${(bottom - top) * this.camera.zoom}px` });
      this.marquee.hidden = false;
      this.render();
    }
  }

  /** The wire two pins would make, the output's end first; none between two pins of one side. */
  private wireBetween(end: PinFound, other: PinFound): Wire | null {
    if (end.side === other.side) return null;
    const [output, input] = end.side === "output" ? [end, other] : [other, end];
    return { from: { node: output.node, pin: output.pin }, to: { node: input.node, pin: input.pin } };
  }

  private released(event: PointerEvent): void {
    this.pinches.delete(event.pointerId);
    const gesture = this.gesture;
    this.gesture = null;
    this.marquee.hidden = true;
    // What can read a dot held stays lit while it is held.
    if (!this.held) this.clearFits();
    if (!gesture) return;
    // Let go where it came down, however it moved on the way: a click, or a tap.
    const still = gesture.kind !== "pan" && gesture.kind !== "move" && gesture.kind !== "marquee" && !gesture.moved && Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) <= this.stillOf(event);
    if (gesture.kind === "aim") {
      if (!still) this.render();
      else if (gesture.on === null || gesture.on === this.held?.from.node) this.letGo();
      else this.land(gesture.on);
    } else if (gesture.kind === "wire" && still) {
      // A dot pressed, not dragged: an output's is held, for the box pressed next to read; an input's changes nothing.
      this.preview = null;
      if (gesture.pressed.side === "output") this.hold(gesture.pressed);
      else this.render();
    } else if (gesture.kind === "pan" && !gesture.moved) {
      this.selection.clear();
      this.render();
    } else if (gesture.kind === "move" && gesture.moved) {
      this.edit(movedBy(gesture.before, gesture.ids, Math.round(this.pointOf(event).x - gesture.from.x), Math.round(this.pointOf(event).y - gesture.from.y)));
    } else if (gesture.kind === "wire") {
      // Where the wire would go is said no longer: the hand has let go of it.
      this.signs.point(null);
      const at = this.pointOf(event);
      const target = pinAt(this.scene, at, this.reachOf(event));
      const wire = target && this.wireBetween(gesture.end, target);
      if (wire) {
        const refused = refusedSaid(this.blueprint, this.setting.kit, wire, this.phrases);
        if (refused) {
          this.preview = null;
          this.work.tell(this.phrases.notWired(refused));
        } else {
          // Wired into what is shown, which a wire pulled off another input is no longer in.
          this.edit(withWire(this.blueprint, wire));
          this.work.tell(this.phrases.wired(this.pinSaid(wire.from.node, wire.from.pin, "output"), this.pinSaid(wire.to.node, wire.to.pin, "input")));
        }
      } else if (target && target.node === gesture.end.node && target.pin === gesture.end.pin) {
        this.preview = null;
        this.render();
      } else this.openMenu(at, { type: gesture.type, side: gesture.end.side }, gesture.end, gesture.detached);
    } else this.render();
  }

  /** Whether a pin is drawn as a dot: a dial's input is not, which nothing is wired into, though it has a row, as its stylesheet says. */
  private dotDrawn(pin: PinFound): boolean {
    const node = this.blueprint.nodes.find((each) => each.id === pin.node);
    return pin.side === "output" || this.setting.kit.kinds.get(node?.kind ?? "")?.role !== "dial";
  }

  /** How far a press may wander and still be let go where it came down: a finger's, or a hand's. */
  private stillOf(event: PointerEvent): number {
    return event.pointerType === "touch" ? STILL.finger : STILL.hand;
  }

  /** How far from a pin a wire let go still finds it: under fingers, a fingertip on the screen, however near the canvas is looked at. */
  private reachOf(event: PointerEvent): number {
    return event.pointerType === "touch" ? Math.max(PIN_REACH, FINGERTIP / this.camera.zoom) : PIN_REACH;
  }

  /**
   * An output's dot pressed and let go where it came down: held, as the
   * LCARS display's FEED holds a conduit, the boxes that can read it lit and
   * the rest stepping back, until a box pressed reads it, or a press
   * anywhere else, or Escape, lets it go. Marta could not drag from a dot a
   * few pixels across to another with a finger, and David sometimes found
   * two presses easier. What to do next is said meanwhile; of a step a press just handed
   * what it gives on, that it reads it now, first.
   */
  private hold(from: PinRef, passedOn = false): void {
    const name = this.outputSaid(from);
    const hands = this.touching() ? "fingers" : "hand";
    this.held = { from, said: passedOn ? this.phrases.holdingOn[hands](this.scene.title(from.node), name) : this.phrases.holding[hands](name) };
    this.canvas.classList.add("holding");
    document.addEventListener("pointerdown", this.pressedAway, true);
    this.render();
  }

  /** A press off the canvas, on the bar, the board or the page, lets go of a dot held, as a press on its empty space does: but + , − and Fit, over it, help to find the box. */
  private readonly pressedAway = (event: Event): void => {
    const target = event.target as Node;
    if (!this.canvas.contains(target) && !this.zoomGroup.contains(target)) this.letGo();
  };

  /** A dot held let go of, nothing done with it, and the question of which input, if one was open. */
  private letGo(): void {
    if (!this.held) return;
    this.held = null;
    this.canvas.classList.remove("holding");
    document.removeEventListener("pointerdown", this.pressedAway, true);
    this.closeMenu?.();
    this.clearFits();
    this.render();
  }

  /** A box pressed with a dot held: it reads it, through the one input of it that takes it, or the one asked for where several do; or nothing is done, and why is said. */
  private land(on: string): void {
    const { held } = this;
    if (!held) return;
    const landing = landingOf(this.work.now, this.setting.kit, held.from, on, this.phrases);
    if (landing.kind === "which") return this.askWhich(on, held.from, landing.wires);
    this.letGo();
    if (landing.kind === "refused") return this.work.tell(this.phrases.notWired(landing.why));
    if (landing.kind === "there") return this.work.tell(this.phrases.readsAlready(this.scene.title(on), this.intoSaid(landing.wire), this.outputSaid(held.from)));
    this.reads(landing.wire);
  }

  /**
   * Which of a box's inputs is to read the dot held, asked at the box, under
   * its title, inside the part of the canvas seen: each by name, and what it
   * would read in place of. Answered, that one reads it; put away, the dot
   * is let go of too.
   */
  private askWhich(on: string, from: PinRef, wires: readonly Wire[]): void {
    const title = this.scene.title(on);
    const placed = this.scene.around([on]);
    const box = this.canvas.getBoundingClientRect();
    const seen = seenRoomOf(this.canvas);
    const choices = wires.map((wire) => {
      const fed = this.work.now.wires.find((each) => each.to.node === wire.to.node && each.to.pin === wire.to.pin);
      return { label: this.intoSaid(wire), ...(fed && { said: this.phrases.which.inPlaceOf(this.outputSaid(fed.from)) }) };
    });
    const left = (placed?.x ?? 0) * this.camera.zoom + this.camera.x;
    const top = ((placed?.y ?? 0) + NODE.header) * this.camera.zoom + this.camera.y;
    const where = { left: Math.max(4, Math.min(left, box.width - WHICH.width - 4)), top: Math.max(seen.top + 4, Math.min(top, seen.bottom - WHICH.head - choices.length * WHICH.row)) };
    this.menuSaid = this.phrases.which[this.touching() ? "fingers" : "hand"](title);
    this.closeMenu = openWhich(
      this.canvas,
      where,
      this.phrases.which.asked(title, this.outputSaid(from)),
      choices,
      (at) => {
        const wire = wires[at];
        if (wire) this.reads(wire);
      },
      () => {
        this.closeMenu = null;
        this.menuSaid = null;
        this.letGo();
      },
    );
    this.showSigns();
  }

  /**
   * A box made to read a dot held, through one of its inputs, in place of
   * whatever fed it, and said. A step handed what it gives on, which nothing
   * reads yet, is held next, so that the press after puts it in the chain:
   * Marta put a Keep rows standing on its own between two steps by three.
   */
  private reads(wire: Wire): void {
    const from = this.outputSaid(wire.from);
    this.edit(withWire(this.work.now, wire));
    this.work.tell(this.phrases.readsNow(this.scene.title(wire.to.node), this.intoSaid(wire), from));
    const next = this.passedOn(wire);
    if (next) this.hold(next, true);
  }

  /**
   * The output of a step a wire hands what it gives on, which nothing reads
   * yet: held next. None of a step that takes the same through another
   * input too, a join, whose other side is what comes next; nor of a
   * picture, a statistic, or anything else.
   */
  private passedOn(wire: Wire): PinRef | null {
    const node = this.work.now.nodes.find((each) => each.id === wire.to.node);
    const kind = node && this.setting.kit.kinds.get(node.kind);
    const type = kind?.inputs.find((pin) => pin.name === wire.to.pin)?.type;
    if (!kind || kind.role !== "step" || kind.inputs.filter((pin) => pin.type === type).length !== 1) return null;
    const out = kind.outputs.find((pin) => pin.type === type && !this.scene.wiredOutOf(wire.to.node).has(pin.name));
    return out ? { node: wire.to.node, pin: out.name } : null;
  }

  /** What an output is called where a box is to read it: its node's title, or, where the node gives more than one, the output of it. */
  private outputSaid(from: PinRef): string {
    const outputs = this.scene.nodes.find((standing) => standing.id === from.node)?.shape.outputs.size ?? 0;
    return outputs > 1 ? this.pinSaid(from.node, from.pin, "output") : this.scene.title(from.node);
  }

  /** The input a wire goes into, as its row calls it. */
  private intoSaid(wire: Wire): string {
    return this.scene.declared(wire.to.node, wire.to.pin, "input")?.label ?? wire.to.pin;
  }

  /**
   * A key pressed on the bench, done if it means anything there. One pressed
   * while a hand drags is done to the blueprint as it is, and stops the drag
   * where it is, which would otherwise write back, when let go, what the key
   * changed; one pressed while a dot is held lets it go, as a press elsewhere
   * does, but F. Escape lets go of one thing, the drag first among what a hand
   * holds; with nothing to let go of it is not the bench's, and is left to
   * the whole window, which it gives back.
   */
  private keyed(event: KeyboardEvent): void {
    const command = keyCommandOf(event, this.keyedOn(event.target));
    if (command === null) return;
    if (command === "let-go") {
      if (!event.defaultPrevented && this.dismiss()) event.preventDefault();
      return;
    }
    if (this.gesture) {
      this.dropGesture();
      this.render();
    }
    // F fits, as Fit's button does, which helps to find the box a dot held is for.
    if (command !== "fit") this.letGo();
    event.preventDefault();
    this.keyDoes[command]();
  }

  /** Where on the bench a key was pressed: in a panel open over it or in a field, which keep every key; on a control; or on the canvas, or anywhere else on it. */
  private keyedOn(target: EventTarget | null): KeyedOn {
    const element = target instanceof Element ? target : null;
    // What holds the bench, or the bench itself once it is a dialog of its own on the whole window, is neither a panel nor a control on it.
    const within = (selector: string) => {
      const found = element?.closest(selector);
      return found !== null && found !== undefined && found !== this.element && this.element.contains(found);
    };
    if (within("[role=dialog]")) return "panel";
    if (within("textarea, select, [contenteditable], input:not([type=checkbox]):not([type=radio]):not([type=range])")) return "field";
    return within("button, a[href], input") ? "control" : "canvas";
  }

  /** These nodes chosen, and nothing else: no other node, and no wire, which Delete would no longer take, and whose words would hide what is said of the nodes. */
  private choose(ids: Iterable<string>): void {
    this.selection = new Set(ids);
    this.chosenWire = null;
  }

  /** What the data says an input under the pointer can be, by its label or its control: where a filter's numbers run, which a title says only to whoever waits for it, and browser zoom does not enlarge. */
  private inputSaid(element: Element | null, node: string, placed: PlacedNode): string | null {
    const name = element?.closest(".wb-row.wb-in")?.querySelector<HTMLElement>(".wb-pin")?.dataset["pin"];
    const hint = name ? this.work.editorsOf(placed).get(name)?.hint : undefined;
    return name && hint ? this.phrases.canBe(this.scene.declared(node, name, "input")?.label ?? name, hint) : null;
  }

  /**
   * What is under the pointer on the canvas, said beside what was done: what flows along a pin or a wire, or what a node does, or what an input pointed at can be, or what a ＋ puts in where; nothing, over the menu or empty space.
   * @param hand whether a pointer that hovers is over it, which a ＋ follows to the wire it is on; a finger passing over a wire chooses it only by a tap
   */
  private hovered(target: EventTarget | null, hand: boolean): void {
    const element = target as Element | null;
    const plus = element?.closest<HTMLElement>(".wb-plus");
    if (plus) {
      clearTimeout(this.pointedLeft);
      return this.signs.point(plus.title);
    }
    const hit = element?.closest<SVGElement>(".wb-wire-hit")?.dataset["to"];
    if (hit) {
      const [node = "", pin = ""] = hit.split("\u0000");
      const wire = this.work.now.wires.find((each) => each.to.node === node && each.to.pin === pin);
      if (hand) this.pointAtWire(wire ?? null);
      return this.signs.point(wire ? this.carried(wire) : null);
    }
    this.pointAtWire(null);
    const pin = element?.closest<HTMLElement>(".wb-pin");
    const node = element?.closest<HTMLElement>(".wb-node")?.dataset["node"];
    const placed = node ? this.work.now.nodes.find((each) => each.id === node) : undefined;
    const kind = placed && this.setting.kit.kinds.get(placed.kind);
    if (!node || !kind) return this.signs.point(null);
    if (!pin) return this.signs.point(this.inputSaid(element, node, placed) ?? this.phrases.node(kind.title, kind.summary));
    const name = pin.dataset["pin"] ?? "";
    const result = this.work.evaluation.get(node);
    const side = pin.dataset["side"] === "output" ? "output" : "input";
    const declared = this.scene.declared(node, name, side);
    const type = declared && this.setting.kit.types.get(declared.type);
    const value = result?.state === "done" ? (side === "output" ? result.outputs[name] : result.inputs[name]) : undefined;
    this.signs.point(this.phrases.pin({ name: declared?.label ?? name, type: type?.label ?? "a value", side, ...(value !== undefined && type && { flowing: type.describe(value) }), ...(declared?.hint && { hint: declared.hint }) }));
  }
}
