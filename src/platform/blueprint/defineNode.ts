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

/** The names a record is keyed by, of each record it may be; none, where it is none. */
type KeysOf<Record> = Record extends object ? keyof Record : never;

/** The names one field of a run's answer is keyed by — its outputs, what it settled — in whichever of the answers it may give holds it. */
type NamesIn<Gives, Field extends keyof Ran> = Gives extends unknown ? (Field extends keyof Gives ? KeysOf<Gives[Field]> : never) : never;

/** Of each field keyed by its kind's names, those a run's answers give it that its kind has not got: an output, or how one is read, it does not declare; an input it does not have, settled, or meant. */
interface Strays<Gives, Inputs extends readonly InputPin[], Outputs extends readonly OutputPin[]> {
  readonly outputs: Exclude<NamesIn<Gives, "outputs">, NameOf<Outputs>>;
  readonly changes: Exclude<NamesIn<Gives, "changes">, NameOf<Outputs>>;
  readonly settled: Exclude<NamesIn<Gives, "settled">, NameOf<Inputs>>;
  readonly means: Exclude<NamesIn<Gives, "means">, NameOf<Inputs>>;
}

/**
 * What a name its kind has not got is held to, which no value is, so that
 * the compiler refuses it where it is given, and only there. Not `never`:
 * a name held to nothing, beside the value the answer gives it, makes the
 * whole record nothing, and every name in it would be refused, the kind's
 * own among them.
 */
interface NoSuchPin {
  readonly "a name its kind has not got": never;
}

/** What a field no run gives is held to — what it settled, written setled — which no value is. */
interface NoSuchField {
  readonly "a field no run gives": never;
}

/** A record that may hold its kind's names, as anything, and no stray: those are named here only to be refused. */
type Without<Names extends PropertyKey, Stray> = { readonly [Name in Names | Extract<Stray, PropertyKey>]?: Name extends Stray ? NoSuchPin : unknown };

/**
 * A pin written apart from its kinds and typed only as a pin is, named by
 * any words at all, would let a run read, and give, any name, and nothing
 * above would hold: what a run is held to where one of its kind's pins is
 * so, which no answer is. One shared is written as the words it is
 * (`as const satisfies InputPin`), as `CAPTION.pin` is.
 */
interface Unnamed {
  readonly "each pin named by the words it is called by, not by any words at all": never;
}

/**
 * What a run's answers are held to, besides what `Running` says: where any
 * of them names what its kind has not got — an output it does not declare,
 * an input it does not have, settled — or a field no run gives, that name
 * is held to what no value is, and the kind does not build. The names are
 * worked out from what the run gives, since TypeScript looks no further
 * into an answer whose type it worked out itself: it lets a name through
 * beside names the kind has, and refuses one alone only where no name is
 * one of them.
 */
type HeldTo<Gives, Inputs extends readonly InputPin[], Outputs extends readonly OutputPin[], Stray extends Strays<Gives, Inputs, Outputs> = Strays<Gives, Inputs, Outputs>, Beyond extends PropertyKey = Exclude<KeysOf<Gives>, keyof Ran>> = string extends NameOf<Inputs> | NameOf<Outputs>
  ? Unnamed
  : [Stray[keyof Stray] | Beyond] extends [never]
    ? unknown
    : {
        readonly [Field in keyof Ran | Beyond]?: Field extends keyof Stray ? Without<Field extends "outputs" | "changes" ? NameOf<Outputs> : NameOf<Inputs>, Stray[Field]> : Field extends keyof Ran ? unknown : NoSuchField;
      };

/**
 * A kind as it is written, its run's answers as it gives them, held to the
 * names it has. Held there, and only once its pins and answers are worked
 * out, so that the holding is no part of working them out: a pin named by
 * any words at all, refused beside the pins instead, made the compiler work
 * out every pin of a kind whose pins hold a function — an editor worked out
 * from the site's files, the way a slider shows its value — as any pin at
 * all, and refuse the kind.
 */
interface Writing<Inputs extends readonly InputPin[], Outputs extends readonly OutputPin[], Gives> extends Omit<Defined<Inputs, Outputs>, "run"> {
  run(inputs: Handed<Inputs>, context: RunContext): Gives & NoInfer<HeldTo<Gives, Inputs, Outputs>>;
}

/**
 * A kind of node, as `NodeKind` says one is, written so that the compiler
 * holds its run to what it declares: it reads only the inputs it names,
 * each as the run hands it — a number a number, words words, a table a
 * table, and nothing where it may be left so — and gives every output it
 * names, each as its type says, and nothing else; what it says it settled,
 * or took a value to mean, is of its own inputs, and how a figure is read,
 * of its own outputs. The run makes every input its type before a node is
 * handed it, so a kind written this way converts nothing, but for a
 * program's figure that is none this time (`PinValues`).
 */
export function defineNode<const Inputs extends readonly InputPin[], const Outputs extends readonly OutputPin[], Gives extends Running<Inputs, Outputs>>(
  kind: Writing<Inputs, Outputs, Gives>,
): Defined<Inputs, Outputs> {
  return kind;
}
