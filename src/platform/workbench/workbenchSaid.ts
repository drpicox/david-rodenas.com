/** Some names said as a person says them: one, two and three, or "A, B and C". */
const and = (names: readonly string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? ""));
/** Words written to follow others, said as a sentence of their own. */
const sentence = (words: string) => `${words.charAt(0).toUpperCase()}${words.slice(1)}.`;

/**
 * Everything the workbench says, in one place: what was just done, what a
 * hand is in the middle of, how to begin, what is under the pointer, what
 * could come next, and the help. Each sentence is said in more than one
 * place — a pin's title on the canvas and the line along its top, the line
 * and the help — and here it is said once, so the two cannot drift apart,
 * and a test can read it as a reader would. It takes plain facts, names and
 * words, and needs nothing of what a blueprint is.
 */
export const workbenchSaid = {
  /** How to begin, while there is nothing else to say: with a hand; with fingers on a canvas in the page, which scroll the page there, the button over it; and with fingers on the whole window, with taps. */
  begin: {
    hand: "Drag a pin to wire it; drop a wire in empty space to add what comes next. Double-click the canvas to add a node.",
    fingers: "Tap Work on it to work on it with your fingers.",
    taps: "Drag a pin to wire it, or into empty space for what comes next. Tap ＋ Node to add a node.",
  },
  /** What an empty canvas says: to a hand, and to fingers. */
  blank: {
    hand: "An empty blueprint. Double-click here, or press the space bar, to add a node.",
    fingers: "An empty blueprint. Tap ＋ Node to add a node.",
  },

  // ---- what was just done, said until the next thing is

  kept: "As you left it: your changes are kept in this browser. Reset goes back to the page's own.",
  /** Of the text put away with what was typed into it, not applied. */
  draftKept: "What you typed into the text is kept, not applied: Text shows it again, to apply it or throw it away.",
  /** Over the text opened again with what was typed into it before, and whether the blueprint changed since. */
  draft: (since: boolean) =>
    since ? "What you typed before, not applied yet. The blueprint has changed since: Apply writes this over it, and Throw away shows it as it is now." : "What you typed before, not applied yet: Apply writes it, and Throw away shows the blueprint as it is.",
  /** Of one opened again on the same visit to the page, with what was done to it still to be taken back. */
  resumed: "As you left it: Undo still takes back what you did to it, and Reset goes back to the page's own.",
  fromALink: "Opened as a link carried it. Reset goes back to the page's own.",
  opened: (title: string) => `Opened here: ${title}`,
  byAnAgent: "Written by an agent. Undo, or Reset, goes back.",
  backToThePage: "Back to the blueprint as the page wrote it.",
  undone: "Undone: Redo does it again.",
  redone: "Done again: Undo takes it back.",
  /** A node added: what it is, and the nodes it is wired from — or the input it is wired into, for one that feeds it. */
  added: (what: string, from: readonly string[], into?: string) => (from.length > 0 ? `${what} added, wired from ${and(from)}.` : into ? `${what} added, wired into ${into}.` : `${what} added.`),
  dialled: (input: string) => `${input} is on the board now, as a dial — and on the canvas, beside the node it turns.`,
  wired: (output: string, input: string) => `Wired: ${output} into ${input}.`,
  notWired: (why: string) => `Not wired: ${why}.`,
  takenAway: (what: readonly string[]) => (what.length === 1 ? `${what[0]} taken away, with its wires. Undo brings it back.` : `${what.length} nodes taken away, with their wires. Undo brings them back.`),
  unwired: (input: string) => `The wire into ${input} taken away. Undo brings it back.`,
  /**
   * A node's other inputs written again because one was, as its kind says,
   * in its words: what it asked before, which would otherwise go without a
   * word, then what it does now, and any dial set to match. What it asked
   * comes first, since the line of a phone holds some fifty letters of it,
   * with no title under a finger to read the rest in.
   */
  refit: (was: string, now: string, dials: readonly string[] = []) => `Before: ${was}. Now: ${now}${dials.length > 0 ? `; ${and(dials)}` : ""}. Undo brings it back.`,
  /** A dial set to match an input it turns: to a value, or to nothing. */
  dialSet: (dial: string, value: string) => (value === "" ? `${dial} cleared` : `${dial} set to ${value}`),
  /** A node's other inputs not written again, because one of them comes from a node the hand did not touch: a dial that turns other inputs too, which would move with it, or a node no hand turns. */
  leftAsking: (node: string, from: string, dial: boolean) => (dial ? `${node} still asks for what ${from} gives, which turns other inputs too: turn it, or Undo.` : `${node} still asks for what ${from} gives: Undo brings it back.`),
  /** The wires out of an output taken away, which may be several: an output feeds as many inputs as are wired to it. */
  unwiredOut: (output: string, count: number) => (count === 1 ? `The wire out of ${output} taken away. Undo brings it back.` : `${count} wires out of ${output} taken away. Undo brings them back.`),
  linkCopied: "A link to this blueprint, as it is now, is copied: whoever opens it sees it so.",

  // ---- what a hand is in the middle of, said while it is

  choosing: "Choose a node, typing to narrow it; Escape closes the menu.",
  choosingNext: "Choose what comes next, typing to narrow it; Escape lets the wire go.",
  wireChosen: "A wire chosen: Delete takes it away; or drag its end off the input it goes into.",

  // ---- what is under the pointer

  /** A pin among others: its label, and the node it is on, as the canvas calls them both. */
  pinOf: (pin: string, node: string) => `${pin} of ${node}`,
  /** What an output looked at is: over its first rows. */
  gives: (node: string, output: string) => `${node} gives ${output}`,
  node: (title: string, summary: string) => `${title}: ${summary}`,
  /** What the data says an input can be: where a filter's numbers run. */
  canBe: (input: string, hint: string) => `${input}: ${hint}.`,
  /** A pin: its name, what flows along it — and what flows now, once the blueprint has run — what dragging it does, and how its input is written. */
  pin: ({ name, type, flowing, side, hint }: { readonly name: string; readonly type: string; readonly flowing?: string; readonly side: "input" | "output"; readonly hint?: string }) =>
    `${name}, ${type}${flowing ? `: ${flowing}` : ""}. ${side === "output" ? "Drag it to an input, or into empty space for what comes next." : "Drag a wire into it, or out of it for what could feed it."}${hint ? ` ${sentence(hint)}` : ""}`,
  /** A wire: what it carries, and, where the input reads it as something else, as what. */
  carries: (type: string, described: string, readAs?: string) => `${type}: ${described}${readAs ? `, read here as ${readAs}` : ""}`,
  letGoInto: (input: string) => `Let go to wire it into ${input}.`,
  letGo: "Let go on a pin to wire it, or in empty space to choose what comes next.",
  notHere: (why: string) => `Not here: ${why}.`,
  /** A dial of the board pointed at: the inputs of the canvas it turns. */
  turns: (dial: string, into: readonly string[]) => `${dial} turns ${into.length > 0 ? and(into) : "nothing yet: wire it into an input"}. It is lit on the canvas.`,
  /** A picture of the board pointed at: the node it comes from. */
  comesFrom: (picture: string, kind: string) => `${picture} comes from the ${kind} node lit on the canvas.`,

  // ---- what could come next, under the canvas

  next: {
    said: "Next:",
    rest: "choose a node, and what could come after it is offered here.",
    nothingAfter: (title: string) => `nothing is offered after ${title}.`,
    take: (kind: string) => `Add it, wired from what is chosen: ${kind}`,
  },

  /** What the hands do, said where the hands are, first what helps most. */
  help: [
    ["Choose a node", "and what could come next is offered under the canvas, some of its rows kept first: a click adds it to its right, where nothing else stands, wired and written."],
    ["Press an output's name", "to look at what it gives: a table's first rows, and what its columns are."],
    ["Drag from a pin", "to wire it: let go on another pin, or in empty space to choose what comes next."],
    ["Double-click, or the space bar,", "to add any node: type what it is called, or what it does in your own words — filter, chart, average."],
    ["Drag a node by its title", "to move it, and the canvas to move about; Ctrl and the wheel zoom; F fits it all; on the whole window, as much of it as can be read, from where its data comes in, or around what is chosen."],
    ["Shift and drag", "chooses several; Delete takes them away, Ctrl+D copies them, Ctrl+Z undoes."],
    ["Undo, or Ctrl+Z,", "takes back the last thing done, and all that was typed into a field at once, Ctrl+Z in the field too; Redo, or Ctrl+Shift+Z, does it again."],
    ["Alt and a click on a pin", "lets go of its wires; so does dragging a wire off its input into empty space."],
    ["◉ beside a value", "puts it on the board as a dial; ▶ on a dial plays it."],
    ["Double-click a title", "to rename the node; a picture's title on the board finds its node."],
    ["Text", "shows the blueprint as text, to read, to copy or to write by hand: what is typed there is kept, not applied, when it is put away by Escape or Close, until Apply writes it or Throw away lets it go."],
    ["The line along the top", "says what was just done, or why it could not be, until the next thing is; and, on its right, what is under the pointer."],
    ["Full screen", "gives it the whole window to work in, as Work on it does under fingers; ← Back to the page, Escape or the browser's Back gives the page back, where you were. ⤢ there hides the browser's own frame too, where it can."],
    ["Escape", "lets go of one thing at a time: a menu or a panel, then a drag, then the keyboard in a node's field, then what is chosen, then the browser's full screen ⤢ took, and last the whole window. A browser that keeps Escape to itself gives its full screen back first."],
  ] as const satisfies readonly (readonly [string, string])[],
};
