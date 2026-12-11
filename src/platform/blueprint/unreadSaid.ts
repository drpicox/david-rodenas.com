/**
 * What a line of a blueprint's text says that cannot be read, as a fact:
 * a quote not closed; a name that cannot name a node; no kind; an @ out of
 * place; a word that is no input and its value; an input with no value; a
 * name another line gave, with a name to give instead; an input its kind
 * does not take; a number, or a yes or no, that is not one; and a name that
 * names nothing where only a wire goes. Said by whoever shows it, in the
 * words it calls the parts of a blueprint by (`unreadSaid`).
 */
export type Unread =
  | { readonly what: "quote" }
  | { readonly what: "name"; readonly text: string }
  | { readonly what: "kind" }
  | { readonly what: "at" }
  | { readonly what: "input"; readonly text: string }
  | { readonly what: "empty"; readonly input: string }
  | { readonly what: "taken"; readonly name: string; readonly line: number; readonly instead: string; readonly kind: string }
  | { readonly what: "notTaken"; readonly kind: string; readonly input: string }
  | { readonly what: "number"; readonly input: string; readonly text: string }
  | { readonly what: "flag"; readonly input: string; readonly text: string }
  | { readonly what: "wire"; readonly input: string; readonly takes: string; readonly text: string };

/** The parts of a blueprint a line that cannot be read is said in the words of, where it names them: a node, an input, and a wire from one. */
interface Parts {
  readonly node: { readonly a: string; readonly one: string };
  readonly input: { readonly a: string };
  readonly wire: { readonly done: string; readonly from: string };
}

/** The canvas's own words for them, which the text of a blueprint is written in, and which an agent is told. */
const CANVAS: Parts = { node: { a: "a node", one: "node" }, input: { a: "an input" }, wire: { done: "wired", from: "from" } };

/**
 * What cannot be read, said as a reader mends it: what is wrong, and, where
 * it helps, what would be right, as in: station: D5. In the canvas's words
 * where it names the parts of a blueprint, or in those a bench is told.
 */
export function unreadSaid(unread: Unread, { node, input, wire }: Parts = CANVAS): string {
  switch (unread.what) {
    case "quote":
      return "a quote is not closed";
    case "name":
      return `${unread.text} cannot name ${node.a}: a name is letters, digits and dashes`;
    case "kind":
      return `a line names a kind of ${node.one}, as in: heat = weather-months station: D5`;
    case "at":
      return `@ ends a line with where the ${node.one} stands: @ 40 120`;
    case "input":
      return `${unread.text} is not ${input.a} and its value, as in: station: D5`;
    case "empty":
      return `${unread.input}: has no value`;
    case "taken":
      return `${unread.name} is the name of line ${unread.line} already: give this one another name, as in: ${unread.instead} = ${unread.kind}`;
    case "notTaken":
      return `${unread.kind} takes no ${unread.input}`;
    case "number":
      return `${unread.input} takes a number, not ${unread.text}`;
    case "flag":
      return `${unread.input} takes yes or no, not ${unread.text}`;
    case "wire":
      return `${unread.input} takes ${unread.takes}, ${wire.done} ${wire.from} ${node.a}: ${unread.text} names none`;
  }
}
