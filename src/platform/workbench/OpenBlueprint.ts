import type { Blueprint, PinRef, PlacedNode, Wire } from "../blueprint/Blueprint";
import { changedOf } from "../blueprint/run/changedOf";
import { type Dial, dialsOf } from "../blueprint/run/dialsOf";
import type { Evaluation, NodeResult } from "../blueprint/Evaluation";
import { evaluateBlueprint } from "../blueprint/run/evaluateBlueprint";
import type { Example } from "../blueprint/text/examplesOf";
import { freshId } from "../blueprint/edits/freshId";
import { holdsOf } from "../blueprint/sentences/holdsOf";
import type { Literal, NodeKind } from "../blueprint/NodeKind";
import { parseBlueprint } from "../blueprint/text/parseBlueprint";
import { printBlueprint } from "../blueprint/text/printBlueprint";
import { type Resolved, resolvedEditor } from "../blueprint/run/resolvedEditor";
import { sameBlueprint } from "../blueprint/edits/sameBlueprint";
import { sameTable } from "../blueprint/tables/sameTable";
import { sentenceOf } from "../blueprint/sentences/sentenceOf";
import { type Suggestion, suggestionsFor } from "../blueprint/run/suggestionsFor";
import type { Table } from "../blueprint/Table";
import { tidyBlueprint } from "../blueprint/layout/tidyBlueprint";
import { uniqueName } from "../blueprint/uniqueName";
import { withDial } from "../blueprint/edits/withDial";
import { withNode } from "../blueprint/edits/withNode";
import { withoutNodes } from "../blueprint/edits/withoutNodes";
import { withoutStep } from "../blueprint/edits/withoutStep";
import { withStepAfter } from "../blueprint/edits/withStepAfter";
import { withValue } from "../blueprint/edits/withValue";
import { withWire } from "../blueprint/edits/withWire";
import type { BenchSetting, Yours } from "../plugin/Bench";
import type { BenchEvent } from "../plugin/BENCH_EVENTS";
import type { Vocabulary } from "../plugin/Vocabulary";
import { type Card, cardsOf } from "./cardsOf";
import { EditHistory } from "./EditHistory";
import { editSaid, type Naming } from "./said/editSaid";
import { movedBy } from "./movedBy";
import { type LastEdit, type RunReport, runReportOf } from "./said/runReportOf";
import { runToldOf } from "./runToldOf";
import { type WorkbenchSaid, workbenchSaid } from "./said/workbenchSaid";

const NONE: Example = { title: "", slug: "", about: "", text: "" };

/** Where what is typed into the text is kept by a bench the page hands nowhere to keep it: here, while the bench stands on the page. */
function heldHere(): NonNullable<BenchSetting["drafts"]> {
  const held = new Map<Example, Draft>();
  return { get: (example) => held.get(example) ?? null, set: (example, draft) => (draft ? held.set(example, draft) : held.delete(example)) };
}

/** What was typed into the text of a blueprint and not applied, and the text it was typed over. */
export interface Draft {
  readonly typed: string;
  readonly over: string;
}

/** What became of one of the page's blueprints on this visit to the page: the blueprint the page wrote, every state it was in since, and what a link carried, where one opened it. */
interface Visit {
  readonly original: Blueprint;
  readonly history: EditHistory<Blueprint>;
  readonly linked?: Blueprint;
}

/** Whose the blueprint open is: as the page wrote it, the reader's own, or as a link carried it, which the reader has not changed. */
export type Whose = "page" | "yours" | "link";

/**
 * A step put in after a node: what it is called; the nodes that read it now,
 * none where it was set beside what it follows; and, where it was set beside
 * a chain it would have changed, the nodes of that chain that read what it
 * follows as before, which the bench names, so that a reader is not left
 * to think it went in where it stands.
 */
export interface Put {
  readonly added: string;
  readonly readers: readonly string[];
  readonly asBefore: readonly string[];
}

/** Where a chain was joined again as a step was taken out of it: the node that fed the step, and the nodes that read it now in its place. */
export interface Joined {
  readonly from: string;
  readonly readers: readonly string[];
}

/** What went as some nodes were taken out: where a chain was joined again, and the dials that went with them, having turned nothing else. */
export interface TakenOut {
  readonly joined: readonly Joined[];
  readonly dials: readonly string[];
}

/**
 * Where a bench stands a step put in: handed the blueprint with the step in
 * it, standing nowhere yet, the outputs wired into it, the first first, the
 * input that one goes into, and the nodes that read it now, it gives the
 * blueprint back with the step where it stands, and whatever it moved to
 * make room for it, in the same step for Undo. A bench that lays its nodes
 * out itself leaves it as it is.
 */
export type StepPlaced = (blueprint: Blueprint, step: { readonly id: string; readonly feeds: readonly PinRef[]; readonly into: string; readonly readers: readonly string[] }) => Blueprint;

const UNPLACED: StepPlaced = (blueprint) => blueprint;

/**
 * Where a bench stands the nodes a text written by hand names anew, whose
 * lines do not say where: handed the blueprint the text makes, every other
 * node standing where it stood, or where its line says, and the names of
 * those, in the order the text writes them, it gives the blueprint back
 * with them where they stand, and whatever it moved to make room for them.
 * A bench that lays its nodes out itself leaves it as it is.
 */
export type AnewPlaced = (blueprint: Blueprint, anew: readonly string[]) => Blueprint;

const UNMOVED: AnewPlaced = (blueprint) => blueprint;

/** An output wired into a step put in, and the input of the step it goes into. */
interface Feed {
  readonly from: PinRef;
  readonly into: string;
}

/**
 * A blueprint of the reader's own still waiting for its first picture: its
 * source, until it has answered, and then the picture put in, until it has
 * run, when the bench is told of it.
 */
interface Begun {
  readonly example: Example;
  readonly source: string;
  readonly picture?: string;
}

/** What the runs of the reader's own edit did to the board, as far as it has been told: whether an answer it moved has been, or is not to be, being a dial's; whether trouble it brought has been; and the blueprint before it, to know what it was of. */
interface Judged {
  moved: boolean;
  troubled: boolean;
  readonly from: Blueprint;
}

/** What the address of each blueprint of the reader's own begins with, the next free number after it. */
const YOURS = "yours-";

/** The node a step put in is run after, on its own, handing it what it would be handed: named as no node of a blueprint can be. */
const HANDED = "\u0000handed";

/** A wire told apart from every other: by the output it leaves and the input it goes into, joined as no name can be. */
const wireKey = (wire: Wire) => [wire.from.node, wire.from.pin, wire.to.node, wire.to.pin].join("\u0000");

/** What a bench keeps of the blueprint open, and beside it; and what it calls the nodes of it. */
export interface Keeping {
  /** Whether what is kept and linked to says where the nodes stand: a bench that lays them out itself has nothing to say. */
  readonly positions: boolean;
  /**
   * What the bench draws beside each state of the blueprint, where it keeps
   * anything: two states of one blueprint with something else beside them are
   * two steps, where a display that lays its nodes out itself had them put by
   * hand on other rows. Told apart as words and numbers are, by what they
   * are: what a reader sees, so that a hand that moved nothing a reader can
   * see made no step for Undo to take back. Kept for Undo only: the reader's
   * version is the blueprint's text, which carries none of it.
   */
  readonly beside?: (state: Blueprint) => string;
  /**
   * What the bench calls a node of a state of the blueprint, where it calls
   * it otherwise than by its title, or its kind's: the list of steps calls a
   * trend by the number it works out, Each decade, wherever it names it, so
   * Undo, Redo and the line under the dials name it so at the list too.
   */
  readonly called?: (state: Blueprint, node: string) => string | undefined;
}

/**
 * The blueprint open at a bench, whichever bench it is: which of the page's
 * examples, the blueprint it is now and every one it was, for undoing, what
 * a run of it made, and the reader's own version of it, kept. Every edit is
 * a new blueprint; every blueprint is run again at once, only what changed
 * running; and a file still on its way is waited for. A bench draws it and
 * hands it what hands do; it tells the bench when to draw again. It needs
 * no page to stand on, so what it decides is tested where there is none.
 */
export class OpenBlueprint {
  /** The example open, and the blueprint it is, which Reset goes back to. */
  example: Example;
  evaluation: Evaluation = new Map();
  /** How many times each node has run here: a bench can show what ran again. */
  readonly runs = new Map<string, number>();
  /** The board the build wrote, while it is still the board of what is open. */
  still: string | undefined;
  /** Whether a run has ended with nothing left waiting for a file: until then the board the build wrote is the better one to show. */
  ran = false;
  /** What there is to say of the last thing done, until the next edit, or the next thing said. */
  private said: string;
  /** How many things have been said: the same words said again are something new to read aloud, where words still standing as the bench is drawn again are not. */
  private times = 0;
  /**
   * The last edit, until the next, and every node's result as it stood before
   * it, which what it changed is told against: nothing, before the first, or
   * once another blueprint is opened. Where it is the reader's own — no Undo,
   * Reset or agent's blueprint, which are counted as what they are — what its
   * runs did to the board, while that is still to be told (`heard`).
   */
  private last: (LastEdit & { readonly before: Evaluation; readonly judged?: Judged }) | null = null;
  /** What the last edit did, as it was last said, and what it was said of: drawn again, a bench asks it again with nothing changed. */
  private reported: { readonly last: LastEdit; readonly evaluation: Evaluation; readonly report: RunReport } | null = null;
  /** What became of the one open on this visit: the blueprint the page wrote, every state it was in since, what a link carried. */
  private visiting: Visit;
  /** Each of the page's blueprints opened on this visit, as it was left, so that opened again Undo still takes back what was done to it. */
  private readonly visits = new Map<Example, Visit>();
  /** What was typed into the text of each of them and not applied — put away, the text keeps it, as every field keeps what is typed into it — where the page keeps it, or else here. */
  private readonly drafts: NonNullable<BenchSetting["drafts"]>;
  /** The blueprints the reader began here, which no page wrote, in the order begun. */
  private readonly yours: Yours[];
  /** The one open, while it waits for its first picture: until its source answers and the picture has run, or the reader turns to something else. */
  private begun: Begun | null = null;
  /** The steps the reader added to the one open that no edit of theirs has yet moved an answer by: told once one does. */
  private readonly feeding = new Set<string>();
  private scheduled = false;
  private stopped = false;
  /** Run only once it is near the screen: a page of blueprints does not run all of them for a reader who reads the first. */
  private awake = false;
  private readonly stopListening: () => void;

  /**
   * What it says, in the words the bench is told for the parts of a
   * blueprint, the canvas's where it is told none: and what a bench says
   * beside it, in the same words, as the panel of its text does, so that a
   * bench that calls them otherwise needs no phrasebook of its own.
   */
  readonly phrases: WorkbenchSaid;

  /**
   * @param drawn told whenever the bench has to draw again: the blueprint changed, or a run of it ended
   * @param kept what is kept and linked to of it, and what the bench keeps beside it
   * @param words the words the bench calls the parts of a blueprint by, which what it says is said in: a feature's, behind a flag, or a bench's own
   * @param pictured told, once it has been drawn, of the first picture a blueprint of the reader's own was given, which they are to see at once
   */
  constructor(
    private readonly setting: BenchSetting,
    private readonly drawn: () => void,
    private readonly kept: Keeping = { positions: true },
    words?: Vocabulary,
    private readonly pictured: (picture: string) => void = () => {},
  ) {
    this.phrases = workbenchSaid.in(words);
    this.yours = [...(setting.yours?.get() ?? [])];
    this.drafts = setting.drafts ?? heldHere();
    const { text, name } = setting.start ?? {};
    // A link of a blueprint of someone's own carries its name: it is none of the page's, and is taken in as one of the reader's own.
    const taken = text !== undefined && name?.trim() ? this.takenIn(name.trim(), text) : undefined;
    const linked = taken ? undefined : text;
    this.example = taken ?? setting.start?.example ?? setting.examples[0] ?? NONE;
    this.visiting = this.visit(this.example, linked ?? setting.own.get(this.example), Boolean(linked));
    this.begun = this.unpictured(this.example);
    // What the browser kept that is the page's own, as this bench writes it, is no version of the reader's to be said to be kept.
    const { phrases } = this;
    this.said = setting.start?.said ?? (taken ? phrases.yours.takenIn(taken.title) : linked ? phrases.fromALink : this.draft ? phrases.draftKept : this.canReset ? phrases.kept : "");
    this.still = this.example === setting.examples[0] && !this.own ? setting.stillBoard : undefined;
    this.stopListening = setting.files.listen(() => this.schedule());
    // The address says which it is, as it says any opened: a reload opens it as it is kept, and takes nothing in again.
    if (taken) setting.opened?.(taken);
  }

  /** The blueprint the page wrote, of the one open, which Reset goes back to. */
  get original(): Blueprint {
    return this.visiting.original;
  }

  /** Every state the one open was in on this visit, which Undo steps back through. */
  private get history(): EditHistory<Blueprint> {
    return this.visiting.history;
  }

  get now(): Blueprint {
    return this.history.now;
  }

  /**
   * Whether it is the reader's own by now, and no longer as the page wrote
   * it: whether what this bench keeps of it, and links to, is no longer what
   * it would keep of the page's. Written back as the page had it, it is the
   * page's again; and what the text of it does not carry — a module a
   * display put on another row, which Undo takes back — makes no version of
   * the reader's: kept, it would be opened again as the page's own.
   */
  get own(): boolean {
    return this.isYours(this.example) || this.whoseIn(this.visiting) !== "page";
  }

  /** Whether Reset has a blueprint the page wrote to go back to: the one open is the reader's version of one, not one of their own. */
  get canReset(): boolean {
    return this.own && !this.isYours(this.example);
  }

  /** The page's blueprints, and after them the reader's own, in the order begun: every blueprint that can be opened here. */
  get examples(): readonly Example[] {
    return [...this.setting.examples, ...this.yours];
  }

  /** Whether a blueprint is one the reader began here, which no page wrote. */
  isYours(example: Example): boolean {
    return this.yours.includes(example as Yours);
  }

  /** What a blueprint of the reader's own can begin from: every kind that brings data in, one on trial only while its flag is on. */
  sources(): NodeKind[] {
    return [...this.setting.kit.kinds.values()].filter((kind) => kind.role === "source" && this.offers(kind));
  }

  /** What there is to say of the last thing done, as it was told: the bench says it until the next thing is done. */
  get notice(): string {
    return this.said;
  }

  /** How many things have been said, the same words again among them: Undo pressed twice says Undone twice, and is to be heard twice. */
  get tellings(): number {
    return this.times;
  }

  get canUndo(): boolean {
    return this.history.canUndo;
  }

  get canRedo(): boolean {
    return this.history.canRedo;
  }

  /** What Undo would take back, in words a reader knows what they did by: nothing, where there is nothing to take back. */
  get undoing(): string {
    return this.history.undoing;
  }

  /** What Redo would do again, in words: nothing, where there is nothing to do again. */
  get redoing(): string {
    return this.history.redoing;
  }

  /** Whose the blueprint open is, and that said beside Reset, and what it means, over it: the page's own, the reader's, or a link's. */
  get whose(): { readonly is: Whose; readonly said: string; readonly about: string } {
    if (this.isYours(this.example)) return { is: "yours", ...this.phrases.whose.begun };
    const is = this.whoseIn(this.visiting);
    return { is, ...this.phrases.whose[is] };
  }

  /**
   * Whether the reader has changed one of the page's blueprints: one opened
   * on this visit, as it was left here; any other, as their browser keeps
   * it, where it keeps one that is not, as this bench writes it, the page's
   * own — which a display that kept the page's own, with nothing changed but
   * where it drew its modules, once did.
   */
  mine(example: Example): boolean {
    if (this.isYours(example)) return true;
    const visit = this.visits.get(example);
    if (visit) return this.whoseIn(visit) === "yours";
    const kept = this.setting.own.get(example);
    return kept !== null && this.seenOf(this.laidOut(kept)) !== this.seenOf(this.laidOut(example.text));
  }

  /**
   * One of the page's examples, opened: as it was left on this visit, Undo
   * still stepping back through what was done to it, or else as the reader
   * left it on another, if they did; and Reset going back to it. Says whether
   * it was another than the one open, which is told.
   */
  open(example: Example): boolean {
    const another = this.opening(example);
    if (another) this.told("example");
    return another;
  }

  /** Another blueprint opened, as the reader opens one, or as one begun or thrown away leaves another open (`open`). */
  private opening(example: Example): boolean {
    if (example === this.example) return false;
    // What a hand did to the one it leaves is a step of its own, whatever it does there when it comes back.
    this.history.close();
    this.example = example;
    const known = this.visits.get(example);
    this.visiting = known ?? this.visit(example, this.setting.own.get(example));
    this.begun = this.unpictured(example);
    this.still = undefined;
    // What the one before made is not this one's: a node called as one of its nodes was may be another kind of node.
    this.evaluation = new Map();
    this.runs.clear();
    this.last = null;
    this.feeding.clear();
    // What was typed into its text and not applied is said first: it is what the reader would not otherwise know is there.
    this.say(this.draft ? this.phrases.draftKept : known && this.canUndo ? this.phrases.resumed(this.canReset) : this.canReset ? this.phrases.kept : this.phrases.opened(example.title));
    // Drawn, and not written: opening changes nothing, and what is kept of it may be newer, written since by another tab of the page.
    this.drawn();
    this.setting.opened?.(example);
    this.wake();
    return true;
  }

  /** What was typed into the text of the blueprint open and not applied, if anything. */
  get draft(): Draft | null {
    return this.drafts.get(this.example);
  }

  /**
   * What was typed into the text, kept for the blueprint open, and said to
   * be, as the text is put away without it being applied: so that a reader
   * who closed it, by Escape as every panel closes, has lost nothing, and
   * knows it is not applied either. Nothing kept, once it is applied or
   * thrown away, or nothing was typed, and no longer said to be.
   */
  keep(draft: Draft | null): void {
    if (!draft) {
      const had = this.draft !== null;
      this.drafts.set(this.example, null);
      // Applied, or thrown away: what said it was kept would be saying what is no longer so.
      if (had && this.said === this.phrases.draftKept) this.tell("");
      return;
    }
    this.drafts.set(this.example, draft);
    this.tell(this.phrases.draftKept);
  }

  /** A blueprint written by someone else — an agent — taken as an edit, so that Undo and Reset still work. */
  ask(text: string): void {
    const before = this.history.now;
    this.history.push(this.laidOut(text), undefined, this.phrases.edit.byAnAgent);
    // The blueprint as it was is no step, and saying Undo goes back would send a reader to take back something else.
    if (this.history.now === before) this.tell(this.phrases.byAnAgentTheSame);
    else {
      this.last = { said: this.history.undoing, how: "done", before: this.evaluation };
      this.say(this.phrases.byAnAgent);
      this.changed();
    }
    this.wake();
  }

  /**
   * Something said of what was just done — by a hand at a bench, whichever
   * bench, or by whatever else changed the blueprint — kept until the next
   * edit, or the next thing said: a run that ends a moment later, which draws
   * the bench again, does not wipe it, as it did when the bench said it.
   */
  tell(words: string): void {
    this.say(words);
    this.drawn();
  }

  /**
   * Words told of something that lasted, no longer said once it is over, if
   * nothing has been said since: the line went on saying a picture's way was
   * lit once Escape had let it go. Not drawn: whoever says it is over is
   * drawing, and drawing again from within would draw twice.
   */
  stopSaying(words: string): void {
    if (this.said === words) this.said = "";
  }

  /** Words to say of what was done, counted; or nothing, which is not something said. */
  private say(words: string): void {
    this.said = words;
    if (words) this.times += 1;
  }

  /** Near the screen: run the blueprint, and from now on whenever it changes. */
  wake(): void {
    this.awake = true;
    this.schedule();
  }

  stop(): void {
    this.stopped = true;
    this.stopListening();
  }

  /**
   * A blueprint of the reader's own, begun from where its data comes from:
   * a source of a kind, alone, called what the kind is — numbered, where a
   * blueprint is called so already — kept among their own, and opened. Once
   * the source has answered, it is given a picture of what it gave, as part
   * of what was begun (`picture`).
   */
  begin(kind: string): Yours {
    const { kit } = this.setting;
    const called = kit.kinds.get(kind)?.title ?? kind;
    const source: PlacedNode = { id: kind, kind, x: 0, y: 0, values: {} };
    const begun = this.added(called, this.phrases.yours.about(called), printBlueprint({ nodes: [source], wires: [] }, kit, { positions: false }));
    this.opening(begun);
    this.tell(this.phrases.yours.begun(begun.title));
    return begun;
  }

  /**
   * A blueprint a link of someone's own carried with its name, taken in
   * among the reader's own here, being none of the page's: under that name,
   * numbered where a blueprint is called so already, and kept as it came,
   * so that it is theirs as the link carried it — a source alone is given
   * no picture, as one begun is — with nothing of the page's for Reset to
   * go back to. Followed again, the link opens the one it was taken in as,
   * or the one of the reader's own it was copied from, while that is as it
   * carries it: so called, numbered or not, and written alike.
   */
  private takenIn(name: string, text: string): Yours {
    const carried = this.seenOf(this.laidOut(text));
    const calledSo = (title: string) => title === name || (title.startsWith(`${name} `) && /^\d+$/.test(title.slice(name.length + 1)));
    const known = this.yours.find((one) => calledSo(one.title) && this.seenOf(this.laidOut(this.setting.own.get(one) ?? one.text)) === carried);
    if (known) return known;
    const taken = this.added(name, this.phrases.yours.linked, text);
    this.setting.own.set(taken, text);
    return taken;
  }

  /**
   * A blueprint of the reader's own, after the others as the page keeps them
   * now: called what it is, numbered where a blueprint is called so already,
   * under an address none of theirs has, given nothing kept under that
   * address before — by one thrown away in another tab of the page, say — and
   * kept with them.
   */
  private added(called: string, about: string, text: string): Yours {
    this.refreshed();
    const title = uniqueName(called, new Set(this.examples.map((example) => example.title)), " ");
    let number = 1;
    while (this.yours.some((one) => one.slug === `${YOURS}${number}`)) number += 1;
    const one: Yours = { title, slug: `${YOURS}${number}`, about, text };
    this.setting.own.set(one, null);
    this.drafts.set(one, null);
    this.yours.push(one);
    this.keepYours();
    return one;
  }

  /** The reader's own read again where the page keeps them, before they are written over: another tab of the page may have begun, renamed or thrown one away since this bench read them. */
  private refreshed(): void {
    const now = this.setting.yours?.get();
    if (now) this.yours.splice(0, this.yours.length, ...now);
  }

  /** A blueprint of the reader's own called something else, kept so: what was typed, without the spaces round it. A name of nothing, or a blueprint of the page's, is left as it is. */
  rename(example: Example, title: string): void {
    this.refreshed();
    const named = title.trim();
    const yours = this.yours.find((one) => one === example);
    if (!yours || !named || named === yours.title) return;
    yours.title = named;
    this.keepYours();
    this.drawn();
  }

  /**
   * A blueprint of the reader's own let go of for good: no longer among the
   * blueprints, and nothing of it kept, its text nor what was typed into it
   * and not applied. The one open is left for the page's first. A blueprint
   * of the page's is never thrown away.
   */
  throwAway(example: Example): void {
    this.refreshed();
    if (!this.isYours(example)) return;
    if (example === this.example) this.opening(this.setting.examples[0] ?? NONE);
    this.yours.splice(this.yours.indexOf(example as Yours), 1);
    this.visits.delete(example);
    this.setting.own.set(example, null);
    this.drafts.set(example, null);
    this.keepYours();
    this.tell(this.phrases.yours.thrownAway(example.title));
    // One fewer to leaf through, which the bench counts, and none perhaps to list.
    this.drawn();
  }

  /** The reader's own blueprints, told again whole, where the page keeps them. */
  private keepYours(): void {
    this.setting.yours?.set([...this.yours]);
  }

  /**
   * A blueprint of the reader's own that is still the source it was begun
   * from, alone, with nothing kept of it since, which is waiting for its
   * first picture: just begun, or begun and left, or the page loaded again,
   * before the source answered. One whose picture the reader took out has
   * been kept since, and is not given another.
   */
  private unpictured(example: Example): Begun | null {
    // One node alone has no wire: a source has nothing to be fed.
    const { nodes } = this.history.now;
    if (nodes.length !== 1 || !this.isYours(example) || this.setting.own.get(example) !== null) return null;
    const only = nodes[0]!;
    return this.setting.kit.kinds.get(only.kind)?.role === "source" ? { example, source: only.id } : null;
  }

  /**
   * The blueprint waiting for its first picture given one, once its source
   * has answered: the first picture what comes next offers it that can be
   * drawn of what the source gave (`painting`), put in after it as a step
   * is, laid out beside it as tidying lays it, but as part of what was
   * begun, which Undo does not take apart, as it does not take the source
   * away. None where the source could not answer, or nothing offered can be
   * drawn, nor in a blueprint the reader changed first, or left for
   * another: they have turned to something else. Once the picture has run,
   * it is handed back, for the bench to be told of once it is drawn.
   */
  private picture(): string | null {
    const begun = this.begun;
    const answer = begun && this.evaluation.get(begun.source);
    if (!begun || (begun.picture === undefined && answer?.state === "waiting")) return null;
    this.begun = null;
    if (begun.example !== this.example) return null;
    if (begun.picture !== undefined) return begun.picture;
    const made = !this.history.canUndo && answer?.state === "done" ? this.painting(begun.source) : null;
    if (!made) return null;
    const laid = tidyBlueprint(made.blueprint, this.setting.kit);
    this.visiting = { original: laid, history: this.historyOf(laid) };
    this.visits.set(this.example, this.visiting);
    this.begun = { ...begun, picture: made.put.added };
    this.changed();
    return null;
  }

  /**
   * The first picture what comes next offers after a node that can be drawn
   * of what the node gave, run once on its own: 246 years are too many bars,
   * and their red why is no picture. Put in after the node (`putting`), not
   * yet made; nothing, where no picture offered can be drawn.
   */
  private painting(id: string): { readonly blueprint: Blueprint; readonly put: Put } | null {
    const { kit } = this.setting;
    for (const offer of this.nextFor(id).filter((each) => kit.kinds.get(each.kind)?.role === "paint")) {
      const node: PlacedNode = { id: freshId(this.history.now, offer.kind), kind: offer.kind, x: 0, y: 0, values: offer.values };
      const feeds: Feed[] = [{ from: { node: id, pin: offer.from }, into: offer.into }, ...(offer.also ? [offer.also] : [])];
      const handed = feeds.map((feed) => this.lastGiven(feed.from));
      if (this.ranAlone(node, feeds, handed)?.state !== "done") continue;
      const made = this.putting(node, feeds[0]!.from, offer.into, UNPLACED, offer.also);
      if (made) return made;
    }
    return null;
  }

  /** A blueprint from its text, tidied when the text does not say where its nodes stand. */
  laidOut(text: string): Blueprint {
    const { blueprint, placed } = parseBlueprint(text, this.setting.kit);
    return placed ? blueprint : tidyBlueprint(blueprint, this.setting.kit);
  }

  /**
   * A new blueprint, kept for undoing, kept, drawn, and run: said, for Undo
   * to name, in the words it is given, or as what changed. One that is the
   * blueprint as it is, to whoever looks at it, is nothing done: no step for
   * Undo to take back with nothing seen to change, and what was said of the
   * last thing done is still to be read.
   *
   * @param said the step in words, where whoever made it names it better than what changed does: Tidy, a module carried to another row
   */
  edit(next: Blueprint, said?: string): void {
    this.step(next, undefined, said);
  }

  /**
   * A new blueprint, joined with the edits under way when they have one key,
   * as one step: said, as the last edit, against how everything stood before
   * the first of them — where the slider dragged began, not its last move —
   * or as nothing, where they came back to where they began.
   */
  private step(next: Blueprint, key?: string, said?: string, dial = false): void {
    const before = this.history.now;
    const joining = this.history.joins(key);
    this.history.push(next, key, said);
    if (this.history.now === before) return this.drawn();
    const cameBack = joining && !this.history.joins(key);
    const under = joining ? this.last : null;
    // What its runs do to the board is told once of the whole edit, however many runs it takes: an edit joined to the one under way is part of it. A dial turned moves an answer as it is meant to.
    this.last = cameBack ? null : { said: this.history.undoing, how: "done", before: under?.before ?? this.evaluation, judged: under?.judged ?? { moved: dial, troubled: false, from: before } };
    this.say("");
    this.changed();
    this.stepsTold(before, this.history.now);
  }

  /**
   * The steps an edit of the reader's added and took out, told one by one,
   * however the bench added them — from a menu, after a node, into a chain,
   * by a ＋, written into the text — and each added watched for until a run
   * reaches a picture with it. A dial or a note is no step: it works nothing
   * out.
   */
  private stepsTold(before: Blueprint, after: Blueprint): void {
    const { kit } = this.setting;
    const steps = (blueprint: Blueprint) => new Set(blueprint.nodes.filter((node) => !["dial", "note"].includes(kit.kinds.get(node.kind)?.role ?? "")).map((node) => node.id));
    const was = steps(before);
    const is = steps(after);
    for (const id of is)
      if (!was.has(id)) {
        this.feeding.add(id);
        this.told("step-added");
      }
    for (const id of was) if (!is.has(id)) this.told("step-removed");
  }

  /** What the reader did, told to be counted (`BenchSetting.told`). */
  private told(what: BenchEvent): void {
    this.setting.told?.(what);
  }

  /** A step back, said with what it took back, so a key pressed is seen to have done something, and what: where there is none to take, nothing happens and nothing is said. */
  undo(): void {
    if (!this.history.canUndo) return;
    const what = this.history.undoing;
    this.history.undo();
    this.last = { said: what, how: "undone", before: this.evaluation };
    this.say(this.phrases.undone(what));
    this.changed();
    this.told("undo");
  }

  redo(): void {
    if (!this.history.canRedo) return;
    const what = this.history.redoing;
    this.history.redo();
    this.last = { said: what, how: "redone", before: this.evaluation };
    this.say(this.phrases.redone(what));
    this.changed();
  }

  /** The blueprint as the page wrote it, again; where the reader began it, there is none to go back to, and nothing happens. */
  reset(): void {
    if (this.isYours(this.example)) return;
    const before = this.history.now;
    this.history.push(this.original, undefined, this.phrases.edit.reset);
    const back = this.history.now !== before;
    if (back) this.last = { said: this.history.undoing, how: "done", before: this.evaluation };
    this.say(this.phrases.backToThePage);
    this.changed();
    if (back) this.told("reset");
  }

  /**
   * A value written on an input, or rubbed out; until the hand that writes it
   * lets go, its edits are one step — the field typed into, and left, which
   * tells the value it holds once more. What the node's kind writes again
   * because of it is written in the same step, which Undo takes back whole,
   * and said, so that nothing it asked before goes without a word. A value
   * the input holds already writes nothing: a field left after Undo put its
   * value back tells it again.
   */
  write(id: string, pin: string, value: Literal | undefined, done: boolean): void {
    const now = this.history.now;
    const key = `${id}\u0000${pin}`;
    const as = this.writtenAs(id, pin);
    if (now.nodes.find((node) => node.id === id)?.values[pin] !== value) {
      const written = withValue(now, id, pin, value);
      const refit = this.refitted(written, id, pin);
      this.step(refit?.blueprint ?? written, key, undefined, as === "dial");
      if (refit) this.tell(refit.said);
    }
    if (!done) return;
    // Told as the hand lets go, once, where what it wrote stands: a hand that came back where it began wrote nothing.
    if (this.history.joins(key)) this.told(as);
    this.history.close();
  }

  /** What writing an input is, to be counted: a dial turned, a table of the reader's own written in, or any other input written. */
  private writtenAs(id: string, pin: string): "dial" | "own" | "choice" {
    const kind = this.setting.kit.kinds.get(this.history.now.nodes.find((node) => node.id === id)?.kind ?? "");
    if (kind?.role === "dial") return "dial";
    const editor = kind?.inputs.find((input) => input.name === pin)?.editor;
    return typeof editor === "object" && editor.kind === "text" && editor.pasted === true ? "own" : "choice";
  }

  /**
   * A node of a kind added, standing where the bench says, with nothing wired
   * into it — or with one input fed from an output there is, which is what a
   * wire let go of in empty space asks for; last, or right after a node it is
   * about, as a note is, so that the board and the text have it beside it.
   * What it is called.
   */
  add(kind: string, at: { readonly x: number; readonly y: number }, fed?: { readonly pin: string; readonly from: PinRef }, beside?: string): string {
    const node: PlacedNode = { id: freshId(this.history.now, kind), kind, x: at.x, y: at.y, values: {} };
    const added = withNode(this.history.now, node, beside);
    this.edit(fed ? withWire(added, { from: fed.from, to: { node: node.id, pin: fed.pin } }) : added);
    return node.id;
  }

  /**
   * A next step taken after a node, written as offered: into the chain where
   * it changes nothing yet, beside it otherwise (`put`), standing where the
   * bench puts it. What it is called, to be chosen in turn, and what reads it
   * now; nothing, for an offer that no longer fits the node.
   */
  follow(id: string, offer: Suggestion, placed: StepPlaced = UNPLACED): Put | null {
    const node: PlacedNode = { id: freshId(this.history.now, offer.kind), kind: offer.kind, x: 0, y: 0, values: offer.values };
    return this.put(node, { node: id, pin: offer.from }, offer.into, placed, offer.also);
  }

  /**
   * A node of a kind put after another, as ＋ Node does with one node chosen:
   * wired from the first of its outputs the kind takes — or from the one
   * asked for, as a ＋ on a wire out of it asks, and no other — into the
   * chain where it changes nothing yet, beside it otherwise, and standing
   * where the bench puts it. Nothing, where the kind takes nothing the node
   * gives there, and nothing is done: the bench adds it on its own.
   */
  putAfter(id: string, kind: string, placed: StepPlaced = UNPLACED, output?: string): Put | null {
    const now = this.history.now;
    const node: PlacedNode = { id: freshId(now, kind), kind, x: 0, y: 0, values: {} };
    const outputs = this.setting.kit.kinds.get(now.nodes.find((each) => each.id === id)?.kind ?? "")?.outputs ?? [];
    for (const { name } of outputs.filter((each) => output === undefined || each.name === output)) {
      const put = this.put(node, { node: id, pin: name }, undefined, placed);
      if (put) return put;
    }
    return null;
  }

  /**
   * Some nodes taken out, as one edit, which one Undo takes back whole: each
   * where it stood in a chain, the chain joined again (`withoutStep`), so
   * that a filter taken out leaves the picture and the figure after it
   * reading what it read, where taking it away left them blank; and with
   * them every dial that turned nothing else, which would stand on the board
   * turning nothing, beside pictures that no longer hear it. Says where it
   * was joined — each node that fed one taken out, and the nodes that read it
   * now in its place, nowhere for nodes that stood in no chain, which go as
   * taking them away takes them, with their wires — and which dials went.
   */
  takeOut(ids: readonly string[]): TakenOut {
    const now = this.history.now;
    const { kit } = this.setting;
    const out = new Set(ids);
    const turnsOnlyWhatGoes = (dial: string) => {
      const turned = now.wires.filter((wire) => wire.from.node === dial);
      return turned.length > 0 && turned.every((wire) => out.has(wire.to.node));
    };
    const dials = now.nodes.filter((node) => !out.has(node.id) && kit.kinds.get(node.kind)?.role === "dial" && turnsOnlyWhatGoes(node.id)).map((node) => node.id);
    const next = withoutNodes(
      ids.reduce((blueprint, id) => withoutStep(blueprint, kit, id), now),
      dials,
    );
    const had = new Set(now.wires.map(wireKey));
    const drawn = next.wires.filter((wire) => !had.has(wireKey(wire)));
    this.edit(next);
    const joined = [...new Set(drawn.map((wire) => wire.from.node))].map((from) => ({ from, readers: [...new Set(drawn.filter((wire) => wire.from.node === from).map((wire) => wire.to.node))] }));
    return { joined, dials };
  }

  /**
   * Whether anything can be put after a node, as ＋ Node puts what is taken
   * with it chosen (`putAfter`): one that gives something, and is no dial,
   * which a hand wires into the input it is to turn. After a picture, a
   * note or a dial, what is taken stands on its own, and the bench asks for
   * it as it does with nothing chosen.
   */
  followable(id: string): boolean {
    const kind = this.setting.kit.kinds.get(this.history.now.nodes.find((each) => each.id === id)?.kind ?? "");
    return kind !== undefined && kind.role !== "dial" && kind.outputs.length > 0;
  }

  /** An input put on the board: a dial wired into it, standing where the bench says, holding what the input holds now. What the dial is called; nothing, for an input that is not there. */
  promote(id: string, pin: string, at: { readonly x: number; readonly y: number }): string | null {
    const result = this.evaluation.get(id);
    const made = withDial(this.history.now, this.setting.kit, id, pin, result?.state === "done" ? result.settled[pin] : undefined, at);
    if (made) this.edit(made.blueprint);
    return made?.dial ?? null;
  }

  /**
   * The blueprint as text to be written in, as a person writes one on a
   * page, leaving where its nodes stand to the bench; but naming every node,
   * where a page names only those a wire comes from, so that a line written
   * among its lines, as a page writes one, given no name, calls no other by
   * another name (`rewrite`).
   */
  text(): string {
    return printBlueprint(this.history.now, this.setting.kit, { positions: false, names: "all" });
  }

  /**
   * The blueprint as its text, written by hand, says it is now, as one edit,
   * which one Undo takes back whole. A node the text still names is the one
   * it was, called what it was, so that whatever a bench keeps of it by its
   * name — a module's row at the display, what is chosen — is still its own,
   * and it stands where it stood, or where its line says; one the text names
   * anew stands where its line says, or else where the bench puts it
   * (`placed`), beside what stands, which moves on, where it is written into
   * a chain, to make room for it, as for a step put in. Where Apply laid the
   * whole of a canvas out again, once a node had been taken out, every node
   * a reader had put somewhere was somewhere else. A text with nothing
   * standing to put its nodes beside, written whole anew, is laid out as a
   * page's is. What the text names anew.
   */
  rewrite(text: string, placed: AnewPlaced = UNMOVED): string[] {
    const read = parseBlueprint(text, this.setting.kit);
    const stood = new Map(this.history.now.nodes.map((node) => [node.id, node]));
    const nodes = read.blueprint.nodes.map((node) => {
      const was = stood.get(node.id);
      return !was || read.standing.has(node.id) ? node : { ...node, x: was.x, y: was.y };
    });
    const anew = nodes.filter((node) => !stood.has(node.id)).map((node) => node.id);
    const unplaced = anew.filter((id) => !read.standing.has(id));
    const written = { ...read.blueprint, nodes };
    if (unplaced.length === 0) this.edit(written);
    else this.edit(unplaced.length === nodes.length ? tidyBlueprint(written, this.setting.kit) : placed(written, unplaced));
    return anew;
  }

  /** A link that opens the blueprint as it now is. */
  link(): string {
    return this.setting.linkTo(this.example, this.keptOf(this.history.now));
  }

  /** The dials of the board, as they now stand. */
  dials(): Dial[] {
    return dialsOf(this.history.now, this.setting.kit, this.setting.files.read, this.evaluation);
  }

  /**
   * What the last edit did, said under the dials until the next one (`runReportOf`):
   * nothing before the first, nor once another blueprint is opened. Worked out
   * again for each run, and for each edit, which every change of the blueprint is.
   */
  get report(): RunReport | null {
    const { last, evaluation } = this;
    if (!last) return null;
    if (this.reported?.last === last && this.reported.evaluation === evaluation) return this.reported.report;
    const { kit } = this.setting;
    const now = this.history.now;
    const ran = [...evaluation].some(([id, result]) => result !== last.before.get(id));
    const report = runReportOf(last, cardsOf(now, kit, last.before), cardsOf(now, kit, evaluation), changedOf(last.before, evaluation), ran, this.phrases);
    this.reported = { last, evaluation, report };
    return report;
  }

  /** The pictures of the board, as the last run left them. */
  cards(): Card[] {
    return cardsOf(this.history.now, this.setting.kit, this.evaluation);
  }

  /** How each input of a node a hand writes is written, as its kind says, worked out from what it was handed. One that takes a table has none: it is read from what feeds it, and words written there would never be read. */
  editorsOf(node: PlacedNode): Map<string, Resolved> {
    const { kit, files } = this.setting;
    const written = (kit.kinds.get(node.kind)?.inputs ?? []).filter((pin) => kit.types.get(pin.type)?.writable === true);
    return new Map(written.map((pin) => [pin.name, resolvedEditor(node, pin, kit, files.read, this.evaluation)]));
  }

  /** What could come after a node, read off what it gave: the kinds on trial among them only while their flag is on. */
  nextFor(id: string): Suggestion[] {
    const { kit } = this.setting;
    return suggestionsFor(this.history.now, id, kit, this.evaluation).filter((offer) => this.offers(kit.kinds.get(offer.kind)));
  }

  /**
   * The node whose data, on its way, what could come after a node waits
   * for, there being nothing to read the next steps off until it has come:
   * the node itself, where the file is its own, or the one before it that
   * reads it; nothing, where nothing is on its way, or where the node gives
   * nothing on, as a picture does not.
   */
  nextComing(id: string): string | undefined {
    const node = this.history.now.nodes.find((each) => each.id === id);
    if ((this.setting.kit.kinds.get(node?.kind ?? "")?.outputs.length ?? 0) === 0) return undefined;
    const result = this.evaluation.get(id);
    if (result?.state === "waiting") return id;
    return result?.state === "blocked" && result.fetching !== undefined ? result.by : undefined;
  }

  /** Whether a kind is offered to be added: every kind, but one on trial while its flag is off. */
  offers(kind: NodeKind | undefined): boolean {
    return kind !== undefined && (kind.flag === undefined || this.setting.isOn?.(kind.flag) === true);
  }

  /**
   * A step put in after an output, as one edit, which one Undo takes back
   * whole. Into the chain (`withStepAfter`) — whatever read the output reads
   * the step — where, put in as it is, it changes nothing yet: run on what
   * the output gives, it gives that back as it was, as a filter does that
   * keeps every row until a value is chosen on it, so that the picture and
   * the figure after it move together then, and only then. Beside the output
   * otherwise, wired from it alone: a picture, a statistic, a table made of
   * the rows, a row a year of a row a month, the ten with the most, the files
   * gathered into boxes, a table joined to another — which would move, or
   * stop, an answer the reader did not move, and say nothing of it — and a
   * step that cannot run yet, which would hold back every answer after it.
   * Nothing put, where it takes nothing the output gives.
   */
  private put(node: PlacedNode, after: PinRef, into: string | undefined, placed: StepPlaced, also?: Suggestion["also"]): Put | null {
    const made = this.putting(node, after, into, placed, also);
    if (made) this.edit(made.blueprint);
    return made?.put ?? null;
  }

  /** The blueprint a step put in after an output makes (`put`), and what it put, not yet made. */
  private putting(node: PlacedNode, after: PinRef, into: string | undefined, placed: StepPlaced, also?: Suggestion["also"]): { readonly blueprint: Blueprint; readonly put: Put } | null {
    const now = this.history.now;
    const spliced = withStepAfter(now, this.setting.kit, after, node, into);
    const input = spliced?.blueprint.wires.find((wire) => wire.to.node === node.id)?.to.pin;
    if (!spliced || input === undefined) return null;
    const feeds: Feed[] = [{ from: after, into: input }, ...(also ? [{ from: also.from, into: also.into }] : [])];
    const out = spliced.blueprint.wires.find((wire) => wire.from.node === node.id)?.from.pin;
    const chained = spliced.readers.length > 0 && out !== undefined && this.changesNothing(node, feeds, out);
    const readers = chained ? spliced.readers : [];
    const blueprint = chained ? spliced.blueprint : withWire(withNode(now, node), { from: after, to: { node: node.id, pin: input } });
    const joined = also ? withWire(blueprint, { from: also.from, to: { node: node.id, pin: also.into } }) : blueprint;
    return { blueprint: placed(joined, { id: node.id, feeds: feeds.map((feed) => feed.from), into: input, readers }), put: { added: node.id, readers, asBefore: chained ? [] : spliced.readers } };
  }

  /**
   * Whether a step, run once on its own on what it would be handed, gives
   * back what the output it follows gave, as it was, read as a table: cell
   * for cell, under the same columns. A step of anything that is no table
   * and becomes none is never said to.
   */
  private changesNothing(node: PlacedNode, feeds: readonly Feed[], out: string): boolean {
    const handed = feeds.map((feed) => this.lastGiven(feed.from));
    const ran = handed.includes(undefined) ? undefined : this.ranAlone(node, feeds, handed);
    const asTable = this.asTable(feeds[0]!.from);
    return ran?.state === "done" && asTable !== undefined && sameTable(asTable(handed[0]), asTable(ran.outputs[out]));
  }

  /** How what an output gives is read as a table: a table as it is, a graph as the table of its files; anything else, not at all. */
  private asTable(output: PinRef): ((value: unknown) => Table) | undefined {
    const type = this.typeOf(output);
    const becomes = type === "table" ? (value: unknown) => value : this.setting.kit.types.get(type ?? "")?.becomes?.["table"];
    return becomes && ((value) => becomes(value) as Table);
  }

  /** What an output gave the last time its node answered: in the last run, or, where the node cannot answer anew, a station's file on its way, what it kept. */
  private lastGiven(from: PinRef): unknown {
    const result = this.evaluation.get(from.node);
    const last = result?.state === "done" ? result : result?.state === "unknown" ? undefined : result?.was;
    return last?.outputs[from.pin];
  }

  /** The type an output gives, as the kind of its node says. */
  private typeOf(output: PinRef): string | undefined {
    const { kit } = this.setting;
    return kit.kinds.get(this.history.now.nodes.find((each) => each.id === output.node)?.kind ?? "")?.outputs.find((pin) => pin.name === output.pin)?.type;
  }

  /**
   * A node run once on its own, in a run that is then let go, handed what is
   * given here for each output wired into it, through a node that only hands
   * it on: so that what a step put in does is known at once, run on what was
   * last given, however long a file on its way takes to come, and nothing
   * else runs for it.
   */
  private ranAlone(node: PlacedNode, feeds: readonly Feed[], handed: readonly unknown[]): NodeResult | undefined {
    const { kit, files } = this.setting;
    const pins = feeds.map((feed, at) => ({ name: String(at), label: "", type: this.typeOf(feed.from) ?? "" }));
    const hands: NodeKind = { name: HANDED, title: "", role: "source", shelf: "", summary: "", inputs: [], outputs: pins, run: () => ({ outputs: Object.fromEntries(handed.map((value, at) => [String(at), value])) }) };
    const alone: Blueprint = {
      nodes: [{ id: HANDED, kind: HANDED, x: 0, y: 0, values: {} }, node],
      wires: feeds.map((feed, at) => ({ from: { node: HANDED, pin: String(at) }, to: { node: node.id, pin: feed.into } })),
    };
    return evaluateBlueprint(alone, { kinds: new Map(kit.kinds).set(HANDED, hands), types: kit.types }, { read: files.read }).get(node.id);
  }

  /**
   * The other inputs of a node written again because one was, as its kind
   * says (`NodeKind.refit`), handed what the node was handed when it last
   * ran: a filter given another column, set to keep every row of it. An
   * input a dial turns, and nothing else, is written on the dial — what the
   * input starts with, where nothing is to be written on it, since a dial
   * always holds something — and the dial is said to be set: it moves on the
   * board too. Said in the kind's words, what it asked before first. None is
   * written where any of them comes from another node: a dial that turns
   * other inputs too, which would move with it, or a node no hand turns; and
   * that is said instead, so that what the node now asks is no surprise.
   */
  private refitted(written: Blueprint, id: string, pin: string): { readonly blueprint: Blueprint; readonly said: string } | null {
    const { kit } = this.setting;
    const node = written.nodes.find((each) => each.id === id);
    const kind = node && kit.kinds.get(node.kind);
    if (!node || !kind?.refit) return null;
    const into = written.wires.filter((wire) => wire.to.node === id);
    // A value written before a wire was drawn into its input stays under the wire, and no run reads it: nor does the kind.
    const own = Object.fromEntries(Object.entries(node.values).filter(([name]) => !into.some((wire) => wire.to.pin === name)));
    const result = this.evaluation.get(id);
    const refit = kind.refit(pin, own, result?.state === "done" || result?.state === "failed" ? result.inputs : {});
    if (!refit) return null;
    const title = (each: PlacedNode) => this.calledIn(written, each);
    let blueprint = written;
    const dials: string[] = [];
    for (const [name, value] of Object.entries(refit.values)) {
      const wire = into.find((each) => each.to.pin === name);
      if (!wire) {
        blueprint = withValue(blueprint, id, name, value);
        continue;
      }
      const from = written.nodes.find((each) => each.id === wire.from.node);
      const dial = from !== undefined && kit.kinds.get(from.kind)?.role === "dial";
      const alone = written.wires.every((each) => each.from.node !== wire.from.node || (each.to.node === id && each.to.pin === name));
      if (!from || !dial || !alone) return { blueprint: written, said: this.phrases.leftAsking(title(node), from ? title(from) : wire.from.node, dial) };
      const held = value ?? kind.inputs.find((input) => input.name === name)?.initial;
      blueprint = withValue(blueprint, from.id, "value", held);
      dials.push(this.phrases.dialSet(title(from), held === undefined ? "" : String(held)));
    }
    return { blueprint, said: this.phrases.refit(refit.was, refit.now, dials) };
  }

  /**
   * One of the page's examples opened for the first time on this visit: as
   * the reader left it, or a link carried it, if either did. Its history knows
   * two blueprints for one when the bench sees one, so that an edit that
   * changes nothing seen is no step, and says each step as what changed.
   */
  private visit(example: Example, own: string | null | undefined, linked = false): Visit {
    const original = this.laidOut(example.text);
    const start = own ? this.laidOut(own) : original;
    const visit = { original, history: this.historyOf(start), ...(linked && own && { linked: start }) };
    this.visits.set(example, visit);
    return visit;
  }

  /** Every state a blueprint will be in, from one: two the same to this bench are one, and each step is said as what changed. */
  private historyOf(start: Blueprint): EditHistory<Blueprint> {
    return new EditHistory(
      start,
      (one, other) => this.same(one, other),
      (from, to) => editSaid(from, to, this.namingOf(from, to), this.phrases.edit),
    );
  }

  /**
   * Whose a blueprint of the page is, as it stands in what became of it, told
   * as a reader tells it (`seenOf`): the page's own, as a link carried it, or
   * else the reader's.
   */
  private whoseIn({ original, history, linked }: Visit): Whose {
    const now = this.seenOf(history.now);
    if (now === this.seenOf(original)) return "page";
    return linked && now === this.seenOf(linked) ? "link" : "yours";
  }

  /**
   * What this bench keeps of a state of the blueprint, and links to: its
   * text, saying where its nodes stand where that is asked, and nothing of
   * what the bench draws beside it; naming each node that would be read back
   * under another name otherwise, as the second of two pictures is once the
   * first was taken out, so that read again — the page loaded again, the
   * link followed — every node is called what it was, and what was typed
   * into its text and kept still names the nodes it named.
   */
  private keptOf(state: Blueprint): string {
    return printBlueprint(state, this.setting.kit, { positions: this.kept.positions, names: "kept" });
  }

  /**
   * A state of the blueprint as a reader tells it from another: what this
   * bench keeps of it, but naming only the nodes a wire comes from, as a page
   * writes it, since a name nothing reads is shown nowhere: one that is the
   * page's own but for such a name is the page's own to whoever looks at it.
   */
  private seenOf(state: Blueprint): string {
    return printBlueprint(state, this.setting.kit, { positions: this.kept.positions });
  }

  /**
   * A node of a state of the blueprint by what this bench calls it: as it
   * says it calls it, where it says (`Keeping.called`), or else by its
   * title, or its kind's.
   */
  private calledIn(state: Blueprint, node: PlacedNode): string {
    return this.kept.called?.(state, node.id) ?? node.title ?? this.setting.kit.kinds.get(node.kind)?.title ?? node.kind;
  }

  /**
   * How this bench names what an edit from one state of the blueprint to the
   * next changed, for Undo to say: a node by what the bench calls it in the
   * state it stands in — the one before, where it is gone, or as it was
   * before the edit changed it; a dial by its name on the board, and what it
   * is set to as the board says it, a station by its name; any other value as
   * its node's row writes it, one chosen from a list the kind keeps — a
   * filter's test, a kind of day — as the list says it, and a column, or a
   * value of one, which the data lists, after what its input is called.
   */
  private namingOf(from: Blueprint, to: Blueprint): Naming {
    const { kit, files } = this.setting;
    const naming: Naming = {
      // A node an edit left as it was is the same in both states, and is called as it is now: a trend the list calls by its number, renamed, is not renamed itself.
      title: (node) => this.calledIn(to.nodes.includes(node) ? to : from, node),
      dial: (node) => kit.kinds.get(node.kind)?.role === "dial",
      input: (blueprint, node, pin) => {
        if (naming.dial(node)) {
          const dial = dialsOf(blueprint, kit, files.read, this.evaluation).find((each) => each.node === node.id);
          return { label: dial?.label ?? naming.title(node), editor: dial?.editor ?? { kind: "text" } };
        }
        const input = kit.kinds.get(node.kind)?.inputs.find((each) => each.name === pin);
        if (!input) return { label: pin, editor: { kind: "text" } };
        const declared = typeof input.editor === "function" ? undefined : input.editor?.kind;
        const editor = resolvedEditor(node, input, kit, files.read, this.evaluation);
        // An input its row gives no name, a note's words, the table of Your own, is all its node takes, and is said after the node's title alone.
        return { label: input.label, editor, listed: editor.kind === "choice" && declared !== "column" && declared !== "values" };
      },
      // Said before the run the edit starts: what was just written, as written, and the rest as the last run left it; a step a wire comes from, as the bench calls it.
      sentence: (blueprint, node) => {
        const own = kit.kinds.get(node.kind)?.sentence;
        const calledSo = (id: string) => {
          const found = blueprint.nodes.find((each) => each.id === id);
          return found ? this.calledIn(blueprint, found) : id;
        };
        return own === undefined ? undefined : sentenceOf(own, holdsOf(node, blueprint, kit, this.evaluation, files.read, calledSo, true));
      },
    };
    return naming;
  }

  /** Whether two blueprints are one step at this bench, for Undo: the same nodes, where they stood, written and wired as they were, and the same beside them. */
  private same(one: Blueprint, other: Blueprint): boolean {
    return sameBlueprint(one, other) && this.kept.beside?.(one) === this.kept.beside?.(other);
  }

  private changed(): void {
    this.setting.own.set(this.example, this.own ? this.keptOf(this.history.now) : null);
    this.drawn();
    this.schedule();
  }

  /**
   * What the run that just ended did of the reader's own last edit, told
   * once each: an answer it moved, where it turned no dial, and a picture it
   * left failing or held back (`runToldOf`); and a step they added by which
   * it moved an answer (`movedBy`).
   */
  private heard(): void {
    // Where nothing is counted, a run is not read for it.
    if (!this.setting.told) return;
    const { last } = this;
    if (!last?.judged) return;
    const { judged } = last;
    const { kit } = this.setting;
    const now = this.history.now;
    const { moved, trouble } = runToldOf(cardsOf(now, kit, last.before), cardsOf(now, kit, this.evaluation));
    if (moved.size > 0 && !judged.moved) {
      judged.moved = true;
      this.told("answer-moved");
    }
    if (trouble && !judged.troubled) {
      judged.troubled = true;
      this.told("trouble");
    }
    for (const id of this.feeding)
      if ([...moved].some((answer) => movedBy(id, answer, judged.from, now, this.evaluation))) {
        this.feeding.delete(id);
        this.told("step-feeds-answer");
      }
  }

  /** Run the blueprint soon — once, however many edits come before — so a slider dragged runs it once a frame, not once an event. */
  private schedule(): void {
    if (this.scheduled || this.stopped || !this.awake) return;
    this.scheduled = true;
    setTimeout(() => {
      this.scheduled = false;
      if (this.stopped) return;
      const before = this.evaluation;
      this.evaluation = evaluateBlueprint(this.history.now, this.setting.kit, { read: this.setting.files.read }, before);
      // A run keeps what did not change: what it made anew is what ran.
      for (const [id, result] of this.evaluation) if (result.state === "done" && result !== before.get(id)) this.runs.set(id, (this.runs.get(id) ?? 0) + 1);
      // The board the build wrote stays until every picture can be drawn here: it would only blink out into "fetching".
      this.ran ||= [...this.evaluation.values()].every((result) => result.state !== "waiting");
      this.heard();
      const pictured = this.picture();
      this.drawn();
      if (pictured !== null) this.pictured(pictured);
    }, 0);
  }
}
