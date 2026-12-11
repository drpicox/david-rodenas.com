import type { Example } from "../blueprint/text/examplesOf";
import type { Kit } from "../blueprint/kitOf";
import type { BenchEvent } from "./BENCH_EVENTS";
import type { Vocabulary } from "./Vocabulary";

/**
 * The files the site serves, as a bench in the browser reads them: at once
 * when they are here; one still on its way throws `Pending`, and whoever
 * listens is told when it arrives.
 */
export interface BenchFiles {
  read(path: string): string;
  /** Told whenever a file arrives or is found missing; returns how to stop being told. */
  listen(listener: () => void): () => void;
}

/**
 * A blueprint of the reader's own, begun at a bench from where its data
 * comes from: one no page wrote, kept in their browser, whose name is theirs
 * to change. Renamed, it is the same blueprint: the one open, and whatever
 * else holds it, see the new name.
 */
export interface Yours extends Example {
  title: string;
}

/** Where a bench stands, and what it is handed. */
export interface BenchSetting {
  readonly kit: Kit;
  readonly files: BenchFiles;
  /** The blueprints the page writes: the first is the one it opens on, any of them can be opened, and Reset goes back to the one open. */
  readonly examples: readonly Example[];
  /**
   * Where to start instead: another of the examples, or a version of it a
   * link carried, and what to say about that; or, where the link carried a
   * name with its text, a blueprint of someone's own, which is none of the
   * page's, to be taken in among the reader's own under that name.
   */
  readonly start?: { readonly example?: Example; readonly text?: string; readonly name?: string; readonly said?: string };
  /** The board the build wrote, shown until the blueprint has run here: the pictures do not blink out while it does. */
  readonly stillBoard?: string;
  /** The reader's own version of each example, told after every edit, and told nothing when it is the example again; of a blueprint of their own, its text as it stands, until it is thrown away. */
  readonly own: { get(example: Example): string | null; set(example: Example, text: string | null): void };
  /**
   * The blueprints the reader began here, which no page wrote, in the order
   * begun, where the page keeps them: read again before one is begun,
   * renamed or thrown away, since another tab of the page may have changed
   * them — one still there handed back as the same one — and told the whole
   * list again once it is. Where it is not handed one, a bench keeps them
   * while it stands on the page.
   */
  readonly yours?: { get(): readonly Yours[]; set(yours: readonly Yours[]): void };
  /**
   * What was typed into the text of each example and not applied, and the
   * text it was typed over, where the page keeps it: told nothing once it is
   * applied or thrown away. Where it is not handed one, a bench keeps it
   * while it stands on the page.
   */
  readonly drafts?: { get(example: Example): { readonly typed: string; readonly over: string } | null; set(example: Example, draft: { readonly typed: string; readonly over: string } | null): void };
  /** Told which example is open, once the reader opens another, so that the address can say it. */
  opened?(example: Example): void;
  /** Whether a flag is on: a kind on trial is offered only while its own is. */
  isOn?(flag: string): boolean;
  /** A link that opens this blueprint as it now is, a version of the example it came from. */
  linkTo(example: Example, text: string): string;
  copy(text: string): Promise<void>;
  /**
   * Told what the reader did at it, to be counted, once each time it is
   * done, by what it is alone (`BENCH_EVENTS`): what every bench does alike
   * is told by the blueprint open (`OpenBlueprint`), what only a bench knows,
   * by the bench.
   */
  told?(what: BenchEvent): void;
  /**
   * The words the reader asked the parts of a blueprint to be called by, a
   * feature's behind a flag, for a bench to say them where it names them,
   * as the canvas does, or to keep its own: the canvas's own, where none
   * were asked for.
   */
  readonly words?: Vocabulary;
  /**
   * The reader asks for the canvas in place of this bench: as their own
   * choice, the flag that asked for this bench is switched off for them,
   * and the place is filled again with the canvas, on the blueprint open
   * here as it is, without a reload. Not handed to the canvas itself.
   */
  instead?(): void;
}

/**
 * Somewhere a blueprint written in a page is worked on, in the still's
 * place: the frame's own workbench, with its canvas and its wires to drag,
 * or another a feature brings behind a flag. Whoever puts it on the page
 * asks no more of it than this, so the page's blueprints, the address that
 * names one, a reader's own version of each, and an agent's blueprint reach
 * every bench alike.
 */
export interface Bench {
  readonly element: HTMLElement;
  /** Put on the page: it can now measure the room it has. */
  placed(): void;
  /** Near the screen: run the blueprint, and from now on whenever it changes. */
  wake(): void;
  /** One of the page's examples, opened here. */
  open(example: Example): void;
  /** A blueprint written by someone else — an agent — shown as an edit, so that it can be undone. */
  ask(text: string): void;
  stop(): void;
}

/** How a bench is made, from where it stands. */
export type BenchMaker = (setting: BenchSetting) => Bench;
