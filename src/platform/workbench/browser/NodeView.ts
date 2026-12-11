import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import type { PlacedNode } from "../../blueprint/Blueprint";
import type { NodeResult } from "../../blueprint/Evaluation";
import type { Kit } from "../../blueprint/kitOf";
import type { InputPin, Literal } from "../../blueprint/NodeKind";
import { nodeShapeOf } from "../../blueprint/nodeShapeOf";
import type { Resolved } from "../../blueprint/resolvedEditor";
import { footSaid } from "../footSaid";
import { InputRow } from "./InputRow";

/** What a node's view is told to show: the node, what was made of it, which of its pins are wired, how each input is written, and whether it is chosen. */
export interface NodeShown {
  readonly node: PlacedNode;
  readonly result: NodeResult | undefined;
  readonly wiredIn: ReadonlySet<string>;
  readonly wiredOut: ReadonlySet<string>;
  readonly editors: ReadonlyMap<string, Resolved>;
  readonly selected: boolean;
  /** Whether it is the one node chosen, which a hand takes out by a button of its own: a finger has no Delete key. */
  readonly alone?: boolean;
  /** What the foot says instead of what came out, when the holder knows better: a dial says its value by name. */
  readonly foot?: string;
  /** The title of the node that holds it back, where one does: the foot names it, as a reader knows it. */
  readonly holder?: string;
  /** Whether it is on the way to no answer of the board, so that nothing done to it changes one: drawn dashed, and said first at its foot. */
  readonly changesNoAnswer?: boolean;
  /** Whether the last edit changed its answer: marked, until the next edit, as the board marks the pictures it changed. */
  readonly changed?: boolean;
}

/** What a node's view asks of whoever holds the blueprint. */
export interface NodeHands {
  /** A value written on an input, or rubbed out; done when the hand that wrote it has let go. */
  write(node: string, pin: string, value: Literal | undefined, done: boolean): void;
  /** An input put on the board as a dial. */
  promote(node: string, pin: string): void;
  rename(node: string, title: string): void;
  /** A look asked for at what an output gives, beside what was pressed. */
  peek(node: string, pin: string, anchor: Element): void;
  /** The node taken out, as Delete takes what is chosen out. */
  takeOut(node: string): void;
}

/** A primitive that a dial can stand for: numbers, words, yes and no. */
const DIALLED = new Set(["number", "text", "flag"]);

/**
 * What a node on the canvas says, in the words the bench is told for the
 * parts of a blueprint: its pins, its buttons, its foot. The workbench's
 * phrasebook says it all; it is spelled out here so a node needs no more.
 */
interface NodeSaid {
  pin(pin: { readonly name: string; readonly type: string; readonly flowing?: string; readonly side: "input" | "output"; readonly hint?: string }): string;
  readonly nodes: {
    readonly rename: string;
    readonly promote: string;
    promoteLabel(name: string): string;
    readonly takeOut: string;
    takeOutLabel(title: string): string;
    readonly takeOutTitle: string;
    unknown(kind: string): string;
  };
  readonly foot: { unknown(kind: string): string };
}

/**
 * One node on the canvas, as Unreal draws one: a header in its role's
 * colour, its outputs on the right, its inputs on the left, each with the
 * control that writes it while no wire does, and a foot that says what came
 * out. It is built once and told what to show again and again; a field a
 * hand is typing in is never built again under it (`InputRow`).
 */
export class NodeView {
  readonly element: HTMLElement;
  private readonly title: HTMLElement;
  /** The kind, said beside a title of the node's own, so a node called "Station" is still seen to be a dial. */
  private readonly kindSaid: HTMLElement;
  private readonly foot: HTMLElement;
  /** Over the node while it is the one chosen, at its left, where nothing of it is pressed: takes it out. */
  private readonly takeOut: HTMLButtonElement;
  private readonly rows = new Map<string, { row: HTMLElement; pin: HTMLElement; input: InputRow }>();
  private readonly outs = new Map<string, HTMLElement>();
  private kind = "";

  constructor(
    private readonly kit: Kit,
    private readonly id: string,
    private readonly hands: NodeHands,
    private readonly phrases: NodeSaid,
  ) {
    this.title = el("span", { class: "wb-title" });
    this.kindSaid = el("span", { class: "wb-kind" });
    this.foot = el("footer", { class: "wb-foot" });
    this.takeOut = el("button", { type: "button", class: "wb-take-out", title: phrases.nodes.takeOutTitle, hidden: true }, phrases.nodes.takeOut);
    this.takeOut.addEventListener("click", () => this.hands.takeOut(this.id));
    this.element = el("div", { class: "wb-node", "data-node": id });
    this.title.addEventListener("dblclick", () => this.rename());
  }

  show({ node, result, wiredIn, wiredOut, editors, selected, alone = false, foot: said, holder, changesNoAnswer = false, changed = false }: NodeShown): void {
    const kind = this.kit.kinds.get(node.kind);
    if (this.kind !== node.kind) this.build(node);
    const shape = nodeShapeOf(kind);
    const foot = said !== undefined && (result === undefined || result.state === "done") ? { said, trouble: false } : footSaid(result, node.kind, this.phrases, holder, changesNoAnswer);
    this.element.className = ["wb-node", `wb-role-${kind?.role ?? "unknown"}`, selected ? "selected" : "", foot.trouble ? "trouble" : "", result?.state === "waiting" ? "waiting" : "", changesNoAnswer ? "no-answer" : "", changed ? "changed" : ""].filter(Boolean).join(" ");
    this.element.style.left = `${node.x}px`;
    this.element.style.top = `${node.y}px`;
    this.element.style.width = `${shape.width}px`;
    this.element.style.height = `${shape.height}px`;
    if (this.title.getAttribute("contenteditable") !== "true") this.title.textContent = node.title ?? kind?.title ?? node.kind;
    this.kindSaid.textContent = node.title !== undefined && kind && node.title !== kind.title ? kind.title : "";
    this.takeOut.hidden = !(selected && alone);
    this.takeOut.setAttribute("aria-label", this.phrases.nodes.takeOutLabel(node.title ?? kind?.title ?? node.kind));
    this.foot.textContent = foot.said;
    this.foot.title = foot.said;
    for (const [pin, out] of this.outs) out.classList.toggle("open", !wiredOut.has(pin));
    const settled = result?.state === "done" ? result.settled : {};
    for (const input of kind?.inputs ?? []) {
      const row = this.rows.get(input.name);
      if (!row) continue;
      const wired = wiredIn.has(input.name);
      row.pin.classList.toggle("open", !wired);
      row.row.classList.toggle("wired", wired);
      const editor = editors.get(input.name);
      if (wired || !editor) row.input.clear();
      else this.showControl(node, input, row.input, editor, settled[input.name]);
    }
  }

  /** The rows a kind has, built once: rebuilt only if the node becomes another kind. */
  private build(node: PlacedNode): void {
    const kind = this.kit.kinds.get(node.kind);
    this.kind = node.kind;
    this.rows.clear();
    this.outs.clear();
    const colour = (type: string) => `var(${this.kit.types.get(type)?.colour ?? "--dim"})`;
    const outputs = (kind?.outputs ?? []).map((pin) => {
      const dot = el("span", { class: "wb-pin open", "data-pin": pin.name, "data-side": "output", style: `--pin: ${colour(pin.type)}`, title: this.phrases.pin({ name: pin.label || pin.name, type: this.kit.types.get(pin.type)?.label ?? pin.type, side: "output" }) });
      this.outs.set(pin.name, dot);
      const look = el("button", { type: "button", class: "wb-label wb-peek", title: `Look at what it gives: ${this.kit.types.get(pin.type)?.label ?? pin.type}` }, pin.label);
      look.addEventListener("click", () => this.hands.peek(this.id, pin.name, look));
      return el("div", { class: "wb-row wb-out" }, look, dot);
    });
    const shape = nodeShapeOf(kind);
    const inputs = (kind?.inputs ?? []).map((pin) => {
      const dot = el("span", { class: "wb-pin open", "data-pin": pin.name, "data-side": "input", style: `--pin: ${colour(pin.type)}`, title: this.phrases.pin({ name: pin.label || pin.name, type: this.kit.types.get(pin.type)?.label ?? pin.type, side: "input", ...(pin.hint && { hint: pin.hint }) }) });
      const edit = el("span", { class: "wb-edit" });
      const row = el("div", { class: "wb-row wb-in", style: `height: calc(var(--bp-row) * ${shape.rows.get(pin.name) ?? 1})` }, dot, pin.label ? el("span", { class: "wb-label" }, pin.label) : null, edit);
      this.rows.set(pin.name, { row, pin: dot, input: new InputRow(edit) });
      return row;
    });
    const rename = el("button", { type: "button", class: "wb-rename", title: "Give it a name of its own (or double-click its title)", "aria-label": this.phrases.nodes.rename }, "✎");
    rename.addEventListener("click", () => this.rename());
    const header = el("header", { class: "wb-head", title: kind?.summary ?? this.phrases.nodes.unknown(node.kind) }, el("span", { class: "wb-glyph", "aria-hidden": "true" }), this.title, this.kindSaid, rename);
    this.element.replaceChildren(header, ...outputs, ...inputs, this.foot, this.takeOut);
  }

  /** The control of one input, and beside it, where a dial can stand for it, a button that puts it on the board. */
  private showControl(node: PlacedNode, input: InputPin, row: InputRow, editor: Resolved, settled: Literal | undefined): void {
    // A list or a box shows what the input starts with; a field is left empty, saying it in grey, so that rubbing it out goes back to it.
    const picked = editor.kind === "choice" || editor.kind === "flag";
    const shownSettled = settled ?? input.initial;
    const label = input.label || input.name;
    const role = this.kit.kinds.get(node.kind)?.role;
    const promote = () => {
      const button = el("button", { type: "button", class: "wb-promote", title: this.phrases.nodes.promote, "aria-label": this.phrases.nodes.promoteLabel(label) }, "◉");
      button.addEventListener("click", () => this.hands.promote(this.id, input.name));
      return [button];
    };
    row.show({
      editor,
      value: node.values[input.name] ?? (picked ? input.initial : undefined),
      options: {
        style: "inline",
        optional: input.optional === true || (!picked && input.initial !== undefined),
        ...(shownSettled !== undefined && { settled: String(shownSettled) }),
        label,
        changed: (written, done) => this.hands.write(this.id, input.name, written, done),
      },
      ...(DIALLED.has(input.type) && role !== "dial" && input.dial !== false && { beside: promote }),
    });
  }

  /**
   * The title made writable in place, its words chosen whole, so that what is
   * typed takes their place; Enter or leaving it renames the node, Escape
   * leaves it as it was. A title no longer writable cannot keep the keyboard,
   * which goes back to where it was: the pen, or the canvas. A name already
   * being written is left to be written: a double click in it chooses a
   * word, as in any field, where beginning it again chose the whole of it,
   * and the next letter typed wrote over everything typed so far.
   */
  rename(): void {
    if (this.title.getAttribute("contenteditable") === "true") return;
    const before = this.title.textContent ?? "";
    const back = keyboardBack(this.title.ownerDocument);
    this.title.setAttribute("contenteditable", "true");
    this.title.focus();
    this.title.ownerDocument.getSelection()?.selectAllChildren(this.title);
    const done = (keep: boolean) => {
      this.title.removeEventListener("blur", blurred);
      this.title.removeEventListener("keydown", key);
      back(this.title);
      this.title.removeAttribute("contenteditable");
      // Spaces round a name are dropped from it: typed, they would rename it to the name it has, a step no one could see.
      const written = (this.title.textContent ?? "").trim();
      if (keep && written !== before) this.hands.rename(this.id, written);
      else this.title.textContent = before;
    };
    const blurred = () => done(true);
    const key = (event: KeyboardEvent) => {
      if (event.key === "Enter") {
        event.preventDefault();
        done(true);
      } else if (event.key === "Escape") done(false);
      event.stopPropagation();
    };
    this.title.addEventListener("blur", blurred);
    this.title.addEventListener("keydown", key);
  }
}
