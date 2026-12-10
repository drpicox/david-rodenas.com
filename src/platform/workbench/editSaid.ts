import type { Blueprint, PlacedNode, Wire } from "../blueprint/Blueprint";
import type { Resolved } from "../blueprint/resolvedEditor";
import { saidBy } from "../blueprint/saidBy";

/**
 * How the bench a blueprint is open at names what an edit changed: a node by
 * its title, and a value written on it as its row, or the board, writes it.
 */
export interface Naming {
  /** What a node is called at the bench: its own title, or its kind's. */
  title(node: PlacedNode): string;
  /** Whether a node is a dial, turned by hand on the board, which is said by its name and what it is set to. */
  dial(node: PlacedNode): boolean;
  /**
   * An input of a node of a blueprint, as the bench writes it: what it is
   * called — a dial's, what the dial is — how a value is written on it, which
   * says the value as a reader chose it, a station by its name; and whether
   * that is from a list of the kind's own whose words say what it is, a
   * filter's test, a kind of day, where a value typed, or a column chosen,
   * is said after what its input is called.
   */
  input(blueprint: Blueprint, node: PlacedNode, pin: string): { readonly label: string; readonly editor: Resolved; readonly listed?: boolean };
}

/** The words an edit is said in, in whichever words the bench is told for the parts of a blueprint. */
export interface EditWords {
  set(dial: string, to: string): string;
  cleared(what: string): string;
  written(node: string, values: readonly string[]): string;
  value(label: string, said: string): string;
  lines(label: string, count: number): string;
  added(nodes: readonly string[]): string;
  addedFrom(node: string, from: string): string;
  addedInto(node: string, into: string): string;
  putAfter(node: string, after: string): string;
  dialled(dial: string): string;
  takenOut(nodes: readonly string[]): string;
  wired(from: string, into: string): string;
  unwired(into: readonly string[]): string;
  rewired(count: number): string;
  renamed(was: string, now: string): string;
  moved(nodes: readonly string[]): string;
}

/** The longest a value is said at, in letters: a long one is said by its first words, which a reader knows it by. */
const LONGEST = 40;

/** A wire told apart from every other: by the output it leaves and the input it goes into, joined as no name can be. */
const wireKey = (wire: Wire) => [wire.from.node, wire.from.pin, wire.to.node, wire.to.pin].join("\u0000");

/** A node of a blueprint by its name in the text, as the bench calls it: by the name, where it has gone. */
const titleIn = (blueprint: Blueprint, id: string, naming: Naming) => {
  const found = blueprint.nodes.find((node) => node.id === id);
  return found ? naming.title(found) : id;
};

/**
 * An edit in words: what changed from one blueprint to the next, said as a
 * reader recognises what they did — a dial set, a value written on a node,
 * a node added or put in after another, nodes taken out, a wire drawn or
 * taken away, a node renamed, nodes moved — so that Undo can say what it
 * would take back, and the line what it took. Worked out from the two
 * blueprints alone, so that it says the same whichever bench, hand or agent
 * made the edit. Nodes come and gone are said first, since the wires and the
 * places that change with them follow from them; then what was written, the
 * wires, the titles, and last where the nodes stand. Nothing, where nothing
 * that is said changed.
 */
export function editSaid(before: Blueprint, after: Blueprint, naming: Naming, words: EditWords): string {
  const was = new Map(before.nodes.map((node) => [node.id, node]));
  const gone = before.nodes.filter((node) => !after.nodes.some((each) => each.id === node.id));
  const come = after.nodes.filter((node) => !was.has(node.id));
  if (gone.length > 0 || come.length > 0)
    return [gone.length > 0 ? words.takenOut(gone.map((node) => naming.title(node))) : "", come.length > 0 ? addedSaid(before, after, come, naming, words) : ""].filter((said) => said !== "").join("; ");
  const kept = after.nodes.map((node) => [was.get(node.id) as PlacedNode, node] as const);
  const written = kept.filter(([one, other]) => changedPins(one, other).length > 0).map(([one, other]) => writtenSaid(after, one, other, naming, words));
  if (written.length > 0) return written.join("; ");
  const wires = wiresSaid(before, after, naming, words);
  if (wires !== "") return wires;
  const renamed = kept.filter(([one, other]) => naming.title(one) !== naming.title(other));
  if (renamed.length > 0) return renamed.map(([one, other]) => words.renamed(naming.title(one), naming.title(other))).join("; ");
  const moved = kept.filter(([one, other]) => one.x !== other.x || one.y !== other.y);
  return moved.length > 0 ? words.moved(moved.map(([, node]) => naming.title(node))) : "";
}

/** The inputs written otherwise on one node than on the other, in the order the second has them, then any it no longer has. */
function changedPins(one: PlacedNode, other: PlacedNode): string[] {
  const pins = [...new Set([...Object.keys(other.values), ...Object.keys(one.values)])];
  return pins.filter((pin) => one.values[pin] !== other.values[pin]);
}

/** The values written on a node: a dial, by its name and what it is set to; any other, by its title, and each value as its row shows it. */
function writtenSaid(after: Blueprint, one: PlacedNode, other: PlacedNode, naming: Naming, words: EditWords): string {
  if (naming.dial(other)) {
    const { label, editor } = naming.input(after, other, "value");
    const value = other.values["value"];
    return value === undefined ? words.cleared(label) : words.set(label, saidBy(editor, value));
  }
  return words.written(
    naming.title(other),
    changedPins(one, other).map((pin) => valueSaid(naming.input(after, other, pin), other.values[pin], words)),
  );
}

/** A value as a row shows it: rubbed out; of several lines, by how many; chosen from a list, as itself; typed, after what its input is called, a long one by its first words. */
function valueSaid({ label, editor, listed }: ReturnType<Naming["input"]>, value: PlacedNode["values"][string] | undefined, words: EditWords): string {
  const said = value === undefined ? "" : saidBy(editor, value);
  if (said === "") return words.cleared(label);
  const lines = said.split("\n").filter((line) => line.trim() !== "").length;
  if (lines > 1) return words.lines(label, lines);
  const space = said.lastIndexOf(" ", LONGEST);
  const short = said.length > LONGEST ? `${said.slice(0, space > 0 ? space : LONGEST)}…` : said;
  return listed ? short : words.value(label, short);
}

/**
 * Nodes added: several, by their titles; a dial, as put on the board; one
 * that took the place of what it follows for whatever read that, as put in
 * after it; one wired from another, or into one; or else alone.
 */
function addedSaid(before: Blueprint, after: Blueprint, come: readonly PlacedNode[], naming: Naming, words: EditWords): string {
  const [node] = come;
  if (come.length > 1 || !node) return words.added(come.map((each) => naming.title(each)));
  if (naming.dial(node)) return words.dialled(naming.input(after, node, "value").label);
  const feed = after.wires.find((wire) => wire.to.node === node.id);
  if (feed) {
    const read = new Set(before.wires.filter((wire) => wire.from.node === feed.from.node && wire.from.pin === feed.from.pin).map((wire) => `${wire.to.node}\u0000${wire.to.pin}`));
    const tookOver = after.wires.some((wire) => wire.from.node === node.id && read.has(`${wire.to.node}\u0000${wire.to.pin}`));
    const from = titleIn(after, feed.from.node, naming);
    return tookOver ? words.putAfter(naming.title(node), from) : words.addedFrom(naming.title(node), from);
  }
  const fed = after.wires.find((wire) => wire.from.node === node.id);
  return fed ? words.addedInto(naming.title(node), titleIn(after, fed.to.node, naming)) : words.added([naming.title(node)]);
}

/** Wires drawn and taken away, where no node came or went: one drawn, in place of the one there was or of none; some taken away; or how many changed. */
function wiresSaid(before: Blueprint, after: Blueprint, naming: Naming, words: EditWords): string {
  const had = new Set(before.wires.map(wireKey));
  const has = new Set(after.wires.map(wireKey));
  const drawn = after.wires.filter((wire) => !had.has(wireKey(wire)));
  const cut = before.wires.filter((wire) => !has.has(wireKey(wire)));
  const [one] = drawn;
  if (one && drawn.length === 1 && cut.length <= 1) return words.wired(titleIn(after, one.from.node, naming), titleIn(after, one.to.node, naming));
  if (drawn.length === 0 && cut.length > 0) return words.unwired(cut.map((wire) => titleIn(after, wire.to.node, naming)));
  return drawn.length + cut.length > 0 ? words.rewired(drawn.length + cut.length) : "";
}
