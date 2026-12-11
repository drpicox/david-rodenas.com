import type { Change, InputPin, Literal, NodeKind, OutputPin, Ran, Refit, RunContext } from "./NodeKind";
import type { StraightLine } from "./StraightLine";
import type { Table } from "./Table";

/**
 * What flows along each type of wire, as a run hands it to a node: a number
 * as a number, words as words, yes or no as true or false — written on the
 * node by hand, turned on a dial, or given by the node before — a table, the
 * straight line a trend fits, and a dial's value as it was written. A
 * feature that brings a type of its own says what flows along it by
 * declaring this again in its own folder, as the source's graph does.
 *
 * Save one thing: a figure a program's answer does not hold this time — a
 * break-even never reached — which the program's node gives as no value
 * rather than a zero, comes as nothing whatever its type, so that a number
 * wired from one is read as a number that is none.
 */
export interface PinValues {
  readonly number: number;
  readonly text: string;
  readonly flag: boolean;
  readonly table: Table;
  readonly line: StraightLine;
  readonly value: Literal;
}

/** What flows along a type no one has said anything of: something to look at before it is used. */
type ValueOf<Type extends string> = Type extends keyof PinValues ? PinValues[Type] : unknown;

/** An input a run may hand nothing: one the node does without, or chooses for itself, which starts with nothing. Any other is handed something, or the node does not run. */
type Unhanded<Pin extends InputPin> = Pin extends { readonly optional: true } ? (Pin extends { readonly initial: Literal } ? never : Pin) : never;

type NameOf<Pins extends readonly { readonly name: string }[]> = Pins[number]["name"];

/** What a node is handed, by the names of its inputs, each as its type says: an input it may do without, and that starts with nothing, may be missing. */
export type Handed<Inputs extends readonly InputPin[]> = {
  readonly [Pin in Exclude<Inputs[number], Unhanded<Inputs[number]>> as Pin["name"]]: ValueOf<Pin["type"]>;
} & {
  readonly [Pin in Unhanded<Inputs[number]> as Pin["name"]]?: ValueOf<Pin["type"]>;
};

/** What a node gives, by the names of its outputs, each as its type says: every one it says it gives. */
export type Given<Outputs extends readonly OutputPin[]> = { readonly [Pin in Outputs[number] as Pin["name"]]: ValueOf<Pin["type"]> };

/** One run of a kind, said in the names it gives itself: what it gives, where it says it gives anything; what it settled of its inputs, and how it read them; how its figures are read. */
export type Running<Inputs extends readonly InputPin[], Outputs extends readonly OutputPin[]> = Omit<Ran, "outputs" | "settled" | "changes" | "means"> &
  ([Outputs[number]] extends [never] ? { readonly outputs?: Given<Outputs> } : { readonly outputs: Given<Outputs> }) & {
    readonly settled?: { readonly [Name in NameOf<Inputs>]?: Literal };
    readonly changes?: { readonly [Name in NameOf<Outputs>]?: Change };
    readonly means?: { readonly [Name in NameOf<Inputs>]?: string };
  };

/** A kind of node written with its inputs and outputs named, so that its run is handed, and gives, what they say. */
export interface Defined<Inputs extends readonly InputPin[], Outputs extends readonly OutputPin[]> extends Omit<NodeKind, "inputs" | "outputs" | "run" | "refit"> {
  readonly inputs: Inputs;
  readonly outputs: Outputs;
  run(inputs: Handed<Inputs>, context: RunContext): Running<Inputs, Outputs>;
  /** Handed the input written, which may be any name a hand or an agent writes on; what is written on the node; and what its last run was handed, some of it, or nothing. */
  refit?(pin: string, values: Readonly<Record<string, Literal>>, handed: Partial<Handed<Inputs>>): Refit | undefined;
}

/**
 * A kind of node, as `NodeKind` says one is, written so that the compiler
 * holds its run to what it declares: it reads only the inputs it names,
 * each as the run hands it — a number a number, words words, a table a
 * table, and nothing where it may be left so — and gives every output it
 * names, each as its type says. The run makes every input its type before
 * a node is handed it, so a kind written this way converts nothing, and
 * cannot read an input it does not have. An output it gives beside those it
 * names is not refused, as TypeScript checks no more of an object it worked
 * the type of out itself; no wire can take one.
 */
export function defineNode<const Inputs extends readonly InputPin[], const Outputs extends readonly OutputPin[]>(kind: Defined<Inputs, Outputs>): Defined<Inputs, Outputs> {
  return kind;
}
