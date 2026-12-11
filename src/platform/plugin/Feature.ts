import type { NodeKind } from "../blueprint/NodeKind";
import type { PinType } from "../blueprint/PinType";
import type { Page } from "../content/Page";
import type { AgentTool } from "./AgentTool";
import type { BenchMaker } from "./Bench";
import type { Site } from "../content/Site";
import type { YearlySource } from "../data/YearlySource";
import type { Flag } from "../flags/Flag";
import type { Program } from "../program/Program";
import type { Command } from "../command/Command";
import type { Vocabulary } from "./Vocabulary";

/** What a program is handed besides its place: the site it stands in, for the few that read it. */
export interface Surroundings {
  readonly site: Site;
}

/**
 * A program a page makes room for: `::name` in the markdown becomes its host.
 * Returns how to stop it. The site is handed over rather than imported,
 * because a feature is also loaded in node — for its stills and its sources —
 * where the browser's copy of the site does not exist.
 */
export type App = (host: HTMLElement, surroundings: Surroundings) => (() => void) | void;

/**
 * What a program's place holds before any script runs, written into the HTML
 * at build time. `read` gives the text of a file the site serves, by the path
 * the browser would ask for it at — so a still and its program read the same data.
 * `dials` are the ones its place named, when a page shows it small; `source`,
 * the lines it was handed, when its place was written as a fenced block.
 */
export type Still = (read: (path: string) => string, dials: readonly string[], source?: string) => string;

/** What a feature is handed when it is installed: the site's one control surface. */
export interface Prompt {
  /** Runs a line as if it had been typed, echo and all. */
  run(line: string): void;
}

/**
 * Everything a feature may plug into, and nothing it must.
 *
 * The frame knows this shape and no feature by name. A feature that wants a
 * command brings one; one that wants a program in a page names it; one that
 * has to do something when the page changes says so. Deleting a feature is
 * deleting its folder and its line in `allFeatures`.
 */
export interface Feature {
  readonly name: string;
  /** Trials a reader can switch the site into, by `flags` or by a link. */
  readonly flags?: readonly Flag[];
  /** Commands it adds to the shell, alongside the site's own. */
  readonly commands?: readonly Command[];
  /**
   * Demonstrations with an input and an output. Each is, without more said, a
   * command, a program in a page, its still, and a tool an agent can call.
   */
  readonly programs?: readonly Program[];
  /** Tools it offers an agent in the reader's browser, besides its programs, which are tools already. */
  readonly tools?: readonly AgentTool[];
  /** Kinds of node it brings a blueprint: its data as sources, and the steps and pictures that only make sense of it. */
  readonly nodes?: readonly NodeKind[];
  /** What flows along wires of its own, besides the numbers, words and tables every blueprint has. */
  readonly pinTypes?: readonly PinType[];
  /**
   * Another bench to work on a blueprint at, by the flag that asks for it:
   * while that flag is on, a blueprint written in a page opens there, not
   * at the frame's own workbench.
   */
  readonly benches?: Readonly<Record<string, BenchMaker>>;
  /**
   * Other words for the parts of a blueprint, by the flag that asks for them:
   * while that flag is on, the frame's own workbench says them where it says
   * node, pin and wire. A bench a feature brings is handed them
   * (`BenchSetting.words`), to say them or to keep its own.
   */
  readonly words?: Readonly<Record<string, Vocabulary>>;
  /** Programs it offers, by the name the markdown calls them. */
  readonly apps?: Readonly<Record<string, App>>;
  /** What stands in a program's place in the HTML, by the program's name. Runs in node: no DOM. */
  readonly stills?: Readonly<Record<string, Still>>;
  /** Open data it keeps a copy of in the repository, refreshed before a build when the year has changed. */
  readonly sources?: readonly YearlySource<unknown>[];
  /** Once, when the page is first set up, with the site it stands in, as a program is handed it. Returns how to undo it. */
  install?(prompt: Prompt, surroundings: Surroundings): (() => void) | void;
  /** Whenever the page changes without a reload, and once for the page it started on. */
  arrive?(page: Page): void;
}
