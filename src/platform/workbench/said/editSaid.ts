import type { Blueprint, PlacedNode, Wire } from "../../blueprint/Blueprint";
import type { Resolved } from "../../blueprint/run/resolvedEditor";
import { saidBy } from "../../blueprint/run/saidBy";
import type { SentencePart } from "../../blueprint/sentences/sentenceOf";
import { sentenceText } from "../../blueprint/sentences/sentenceText";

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
  /**
   * A node of a blueprint said by its kind's own sentence, each blank filled
   * with what its input holds as it is written now, or else as the last run
   * left it (`holdsOf`); nothing, where its kind has no sentence of its own,
   * which would say it no better than its row does.
   */
  sentence(blueprint: Blueprint, node: PlacedNode): readonly SentencePart[] | undefined;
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
  /** A dial put on the board, by its name, and, where that is only what the input it turns is called, by the node it is on. */
  dialled(dial: string, on?: string): string;
  takenOut(nodes: readonly string[]): string;
  wired(from: string, into: string): string;
  unwired(into: readonly string[]): string;
  rewired(count: number): string;
  renamed(was: string, now: string): string;
  moved(nodes: readonly string[]): string;
  reordered(nodes: readonly string[]): string;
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
 * taken away, a node renamed, nodes moved or put in another order — so that
 * Undo can say what it would take back, and the line what it took. Worked
 * out from the two blueprints alone, so that it says the same whichever
 * bench, hand or agent made the edit. Nodes come and gone are said first,
 * since the wires and the places that change with them follow from them;
 * then what was written, the wires, the titles, where the nodes stand, and
 * last their order. Nothing, where nothing that is said changed.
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
  if (moved.length > 0) return words.moved(moved.map(([, node]) => naming.title(node)));
  // The board shows its pictures, and the text its lines, in the order of the nodes: text applied with its lines moved changes it, and nothing else.
  const reordered = movedInOrder(before, after);
  return reordered.length > 0 ? words.reordered(reordered.map((node) => naming.title(node))) : "";
}

/**
 * The nodes that stand elsewhere in the order of the next blueprint: all but
 * the most that kept the order they had among themselves, so that a line
 * moved past several is said by itself, and not with every line it passed.
 * Of two ways of keeping as many, the one that keeps the nodes the first
 * blueprint has first.
 */
function movedInOrder(before: Blueprint, after: Blueprint): PlacedNode[] {
  const was = before.nodes.map((node) => node.id);
  const now = after.nodes.map((node) => node.id);
  // The most nodes that keep their order among the first i of the one and the first j of the other.
  const most: number[][] = [];
  const kept = (i: number, j: number) => most[i]?.[j] ?? 0;
  for (let i = 1; i <= was.length; i += 1) {
    const row: number[] = [];
    most[i] = row;
    for (let j = 1; j <= now.length; j += 1) row[j] = was[i - 1] === now[j - 1] ? kept(i - 1, j - 1) + 1 : Math.max(kept(i - 1, j), kept(i, j - 1));
  }
  // Read back from the last of each, keeping every node the two agree on.
  const stayed = new Set<string>();
  for (let i = was.length, j = now.length; i > 0 && j > 0; ) {
    if (was[i - 1] === now[j - 1]) {
      stayed.add(now[j - 1] ?? "");
      i -= 1;
      j -= 1;
    } else if (kept(i - 1, j) >= kept(i, j - 1)) i -= 1;
    else j -= 1;
  }
  return after.nodes.filter((node) => !stayed.has(node.id));
}

/** The inputs written otherwise on one node than on the other, in the order the second has them, then any it no longer has. */
function changedPins(one: PlacedNode, other: PlacedNode): string[] {
  const pins = [...new Set([...Object.keys(other.values), ...Object.keys(one.values)])];
  return pins.filter((pin) => one.values[pin] !== other.values[pin]);
}

/**
 * The values written on a node: a dial, by its name and what it is set to;
 * a step whose kind has a sentence of its own, by the parts of it that hold
 * them, where it says them well; any other, by its title, and each value as
 * its row shows it.
 */
function writtenSaid(after: Blueprint, one: PlacedNode, other: PlacedNode, naming: Naming, words: EditWords): string {
  if (naming.dial(other)) {
    const { label, editor } = naming.input(after, other, "value");
    const value = other.values["value"];
    return value === undefined ? words.cleared(label) : words.set(label, saidBy(editor, value));
  }
  const changed = changedPins(one, other);
  return (
    sentenceSaid(after, other, changed, naming, words) ??
    words.written(
      naming.title(other),
      changed.map((pin) => valueSaid(naming.input(after, other, pin), other.values[pin], words)),
    )
  );
}

/** A value said at a glance: a long one by its first words, cut where a word ends. */
function cut(said: string): string {
  const space = said.lastIndexOf(" ", LONGEST);
  return said.length > LONGEST ? `${said.slice(0, space > 0 ? space : LONGEST)}…` : said;
}

/** How many lines a value written fills, as the input it is written in says it: none, rubbed out. */
const linesOf = (said: string) => said.split("\n").filter((line) => line.trim() !== "").length;

/** A value as a row shows it: rubbed out; of several lines, by how many; chosen from a list, as itself; typed, after what its input is called, a long one by its first words. */
function valueSaid({ label, editor, listed }: ReturnType<Naming["input"]>, value: PlacedNode["values"][string] | undefined, words: EditWords): string {
  const said = value === undefined ? "" : saidBy(editor, value);
  if (said === "") return words.cleared(label);
  const lines = linesOf(said);
  if (lines > 1) return words.lines(label, lines);
  return listed ? cut(said) : words.value(label, cut(said));
}

/** Where a part of a sentence says something of its own: at a comma, a semicolon or a colon, which it starts with. */
const STARTS = /^[,;:] /;

/**
 * A sentence cut into the parts it says one thing in: where its words come
 * to a comma, a semicolon or a colon, and where a part in brackets begins
 * with one; a part in brackets is never cut, and one that begins with none
 * goes with what it follows, as a filter's value goes with its test.
 */
function clausesOf(parts: readonly SentencePart[]): SentencePart[][] {
  const clauses: SentencePart[][] = [[]];
  const add = (part: SentencePart, starts: boolean) => {
    if (starts) clauses.push([]);
    clauses[clauses.length - 1]?.push(part);
  };
  for (const part of parts)
    if ("words" in part) for (const words of part.words.split(/(?=[,;:] )/)) add({ words }, STARTS.test(words));
    else add(part, "run" in part && STARTS.test(part.run[0] && "words" in part.run[0] ? part.run[0].words : ""));
  return clauses.filter((clause) => clause.length > 0);
}

/** The inputs a part of a sentence says, where it says them: not in a part in brackets it leaves unsaid. */
const blanksSaid = (parts: readonly SentencePart[]): string[] => parts.flatMap((part) => ("blank" in part ? [part.blank] : "run" in part && part.said ? blanksSaid(part.run) : []));

/** A part of a sentence with what each input holds said at a glance, as a row shows a value: a long one by its first words. */
const glanced = (parts: readonly SentencePart[]): SentencePart[] =>
  parts.map((part) => ("blank" in part ? { ...part, holds: cut(part.holds) } : "run" in part ? { ...part, run: glanced(part.run) as typeof part.run } : part));

/**
 * Values written on a step said by its kind's own sentence, as it now
 * reads: the parts of it that hold them, Keep the rows where year is at
 * least 2015 — after its title, where it has one of its own, the page's or
 * a reader's, or where they are not where the sentence begins, so that the
 * step is known. Nothing, for its row to say instead, where that would say
 * it badly: a value rubbed out, or of several lines, which a sentence says
 * as nothing, or all on one line; a value its sentence leaves unsaid, a no,
 * or a part that holds nothing yet, a file on its way, which would leave a
 * hole in it.
 */
function sentenceSaid(after: Blueprint, node: PlacedNode, changed: readonly string[], naming: Naming, words: EditWords): string | undefined {
  const sentence = naming.sentence(after, node);
  const whole = (pin: string) => {
    const value = node.values[pin];
    return value !== undefined && linesOf(saidBy(naming.input(after, node, pin).editor, value)) === 1;
  };
  if (!sentence || !changed.every(whole)) return undefined;
  const clauses = clausesOf(sentence);
  const holding = clauses.filter((clause) => blanksSaid(clause).some((blank) => changed.includes(blank)));
  const said = new Set(holding.flatMap(blanksSaid));
  const full = holding.every((clause) => clause.every((part) => !("blank" in part) || part.holds.trim() !== ""));
  if (!changed.every((pin) => said.has(pin)) || !full) return undefined;
  const texts = holding.map((clause) => sentenceText(glanced(clause)).replace(STARTS, "").trim());
  if (holding[0] === clauses[0] && node.title === undefined) return texts.join(", ");
  const [first = "", ...rest] = texts;
  return words.written(naming.title(node), [holding[0] === clauses[0] ? `${first.charAt(0).toLowerCase()}${first.slice(1)}` : first, ...rest]);
}

/**
 * Nodes added: several, by their titles; a dial, as put on the board; one
 * that took the place of what it follows for whatever read that, as put in
 * after it; one wired from another, or into one; or else alone.
 */
function addedSaid(before: Blueprint, after: Blueprint, come: readonly PlacedNode[], naming: Naming, words: EditWords): string {
  const [node] = come;
  if (come.length > 1 || !node) return words.added(come.map((each) => naming.title(each)));
  if (naming.dial(node)) return dialledSaid(after, node, naming, words);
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

/**
 * A dial put on the board, by its name: where that is what the one input it
 * turns is called, as ◉ calls the dial it puts there, by the node that input
 * is on too, since "of" alone says nothing of which.
 */
function dialledSaid(after: Blueprint, dial: PlacedNode, naming: Naming, words: EditWords): string {
  const { label } = naming.input(after, dial, "value");
  const [into, ...others] = after.wires.filter((wire) => wire.from.node === dial.id);
  const node = into && others.length === 0 ? after.nodes.find((each) => each.id === into.to.node) : undefined;
  const calledAsItsInput = node !== undefined && into !== undefined && naming.input(after, node, into.to.pin).label === label;
  return calledAsItsInput ? words.dialled(label, naming.title(node)) : words.dialled(label);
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
