import type { Change, Literal, Painting } from "./NodeKind";

/** A node that ran: what it was handed, what it gave, and what it painted. */
export interface Done {
  readonly state: "done";
  readonly inputs: Readonly<Record<string, unknown>>;
  readonly outputs: Readonly<Record<string, unknown>>;
  readonly painting?: Painting;
  readonly settled: Readonly<Record<string, Literal>>;
  /** One line on what came out. */
  readonly said: string;
  /** How the figures it gave that are changes are read, by output, to be handed on with them. */
  readonly changes?: Readonly<Record<string, Change>>;
  /** What the values it was handed meant, as it took them, by input, where it said. */
  readonly means?: Readonly<Record<string, string>>;
  /** What it ran on, to know whether it has to run again. */
  readonly key: readonly unknown[];
}

/** A node that could not do what it was asked, and why, in words. */
export interface Failed {
  readonly state: "failed";
  readonly inputs: Readonly<Record<string, unknown>>;
  readonly message: string;
  readonly key: readonly unknown[];
  /** What it gave the last time it answered, kept while it cannot answer anew. */
  readonly was?: Done;
}

/**
 * Where each node of a blueprint stands after a run: done; failed, and why;
 * waiting for a file; held back by a node before it that did not answer;
 * missing an input it has to be given; or of a kind there is none of.
 *
 * A node held back is held back `by` the node that holds it back in the end,
 * however far back along the wires — the first that is not held back itself
 * — and, where that one waits for a file, is said to be `fetching` it. A node
 * a run cannot answer anew keeps what it `was` the last time one did, so that
 * whoever shows it can show the last answer, rather than none.
 */
export type NodeResult =
  | Done
  | Failed
  | { readonly state: "waiting"; readonly path: string; readonly was?: Done }
  | { readonly state: "blocked"; readonly by: string; readonly fetching?: string; readonly was?: Done }
  /** Missing the inputs it has to be given, by the labels a reader sees them by on the node. */
  | { readonly state: "missing"; readonly pins: readonly string[]; readonly was?: Done }
  | { readonly state: "unknown" };

/** Every node's result, by its id. */
export type Evaluation = ReadonlyMap<string, NodeResult>;
