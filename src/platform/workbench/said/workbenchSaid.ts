import type { Vocabulary } from "../../plugin/Vocabulary";

/** Some names said as a person says them: one, two and three, or "A, B and C". */
const and = (names: readonly string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? ""));
/** Words written to follow others, said as a sentence of their own. */
const sentence = (words: string) => `${words.charAt(0).toUpperCase()}${words.slice(1)}.`;
/** Words that begin a sentence. */
const first = (words: string) => `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
/** A name that something belongs to: Trend's, and Bars', whose s would be said twice. */
const whose = (name: string) => (name.endsWith("s") ? `${name}'` : `${name}'s`);

/** The canvas's own words, which are Unreal's: what the workbench says while no feature asks for others. */
const CANVAS: Vocabulary = {
  node: { a: "a node", one: "node", many: "nodes" },
  input: { a: "an input", one: "input", many: "inputs" },
  output: { a: "an output", one: "output", many: "outputs" },
  pin: { a: "a pin", one: "pin", many: "pins" },
  wire: { a: "a wire", one: "wire", many: "wires", verb: "wire", done: "wired", from: "from", into: "into", outOf: "out of" },
  dial: { a: "a dial", one: "dial", many: "dials", verb: "turn", does: "turns", done: "turned" },
  canvas: { one: "canvas", the: "the canvas", on: "on the canvas" },
  board: { one: "board", the: "the board", on: "on the board" },
};

/** The workbench's phrasebook, in the words it is given for the parts of a blueprint. */
function saidIn(words: Vocabulary) {
  const { node, input, output, pin, wire, dial, canvas, board } = words;
  const add = `＋ ${first(node.one)}`;
  /**
   * What the hands do, said where the hands are: first how a blueprint is
   * read and changed, which is what a reader comes for — a dial turned, how
   * a picture is worked out, the next step put in, Undo, New — then the
   * rest of what a hand does, and no key, which are said apart, last.
   */
  const help: readonly (readonly [string, string])[] = [
    [
      `${first(dial.verb)} ${dial.a} ${board.on}`,
      `and the pictures are drawn again with the value chosen. Under the ${dial.many} is what the last thing done did, until the next: each figure it changed, as it is now and as it was, then the pictures drawn again. A tag that says changed marks each ${node.one} ${canvas.on} and each picture whose answer it changed, and a figure it changed says under it what it was. ↶ Undo there takes it back, and Redo, there in its place, does it again.`,
    ],
    [
      "How is this worked out?",
      `under a picture ${board.on}, as a press on its figure does, chooses the ${node.one} that works it out — the trend, for the change each decade, not the number that shows it — brings it into the middle of ${canvas.the}, near enough to read, and lights what the picture stands on, back to where its data comes in, while the rest stands back, for as long as that ${node.one} is the one chosen.`,
    ],
    [
      `Choose ${node.a}`,
      `and what could come next is offered under ${canvas.the}, some of its rows kept first: a click puts it in after it. A step that changes nothing yet, keeping every row until a value is chosen on it, goes into the chain: whatever read the ${node.one} reads it, a column further on, and the answers after it move together when the value is chosen; one Undo takes it out again, with every ${wire.one} it took over. One that would change an answer at once, or makes something else of what it is given, a picture, a statistic, stands beside it. Either way it is ${wire.done} and written.`,
    ],
    [
      "Undo",
      "takes back the last thing done, which it names, pointed at, and the line says once it has, but never something that changed nothing. All that was typed into a field at once is one thing, taken back whole, even with the keyboard still in the field; in a box of several lines, each line typed is one, and each paste. Redo does it again, and is named the same way.",
    ],
    ["New", `on the whole window, begins a blueprint of your own: choose where its data comes from, and it opens with a picture of it ${board.on}. This browser keeps it, and Examples lists it among yours, to rename or throw away.`],
    ["Reset", "goes back to the blueprint as the page wrote it. Beside it is whose the one open is: the page's own; from a link, as a link carried it, until you change it; or yours, which this browser keeps and ● marks among the Examples."],
    [
      first(wire.a),
      `goes from ${output.a}, on the right of ${node.a}, ${wire.into} ${input.a} on the left of another, of the same colour: a table ${wire.into} a table, a number ${wire.into} a number. While one is dragged, the ${pin.many} it fits are lit; pointed at, it says what it carries.`,
    ],
    [
      `＋ on ${wire.a}`,
      `puts ${node.a} in after what the ${wire.one} carries, offering only what takes that. It stands halfway along every ${wire.one} out of the ${node.one} chosen, along the ${wire.one} chosen and along ${wire.a} pointed at, but on none ${wire.outOf} ${dial.a}, which is ${wire.done} by hand ${wire.into} what it ${dial.does}; on a phone, only once Work on it has given the blueprint the whole window. A step that changes nothing yet, a filter keeping every row, goes into the chain, and whatever read what the ${wire.one} carries reads it; anything else stands beside it, ${wire.done} ${wire.from} the same place, and the line along the top says that nothing reads it yet.`,
    ],
    [`Press ${output.a}'s name`, `to look at what it gives: a table's first rows, and what its columns are, as they are now while it is open, ${dial.a} played or a file come.`],
    [`Drag from ${pin.a}`, `to ${wire.verb} it: let go on another ${pin.one}, or in empty space to choose what comes next, which stands where the ${wire.one} was let go, though never to the left of what feeds it nor to the right of what it feeds, and on no other ${node.one}.`],
    [
      `Press ${output.a}'s ${pin.one}`,
      `and then ${node.a}, or tap them, to ${wire.verb} them without dragging: the ${wire.one} goes ${wire.into} the ${input.one} of it that takes what the ${pin.one} gives, and where more than one does, you choose which. A step handed what it gives on, which nothing reads yet, is held next, so that a third press puts it in the chain. A press elsewhere lets go, and one beside a ${pin.one} of ${node.a} is a press on that ${node.one}; under fingers, ${output.a}'s ${pin.one} is taken by a tap a fingertip from it.`,
    ],
    [add, `to add any ${node.one}, which it puts in after the one chosen, as what comes next is, unless that is a picture or ${dial.asNode ?? dial.a}: type what it is called, or what it does in your own words — filter, chart, average.`],
    [`Drag ${node.a} by its title`, `to move it, and ${canvas.the} to move about; + and − at the foot of ${canvas.the} come nearer and go further, and a double-click, or two taps, comes nearer where it lands; Fit, under them, fits as much of it as can be read, from where its data comes in, or around what is chosen, in the page as on the whole window, so that a browser zoomed in draws it bigger.`],
    ["Double-click a title", `to rename the ${node.one}, as ✎ beside it does, and Rename under ${canvas.the}.`],
    ["Rename and Take out", `under ${canvas.the}, while one ${node.one} is chosen, rename it where its title stands, and take it out, joining again the chain it stood in: whatever read it reads what fed it. Undo brings it back.`],
    ["◉ beside a value", `puts it ${board.on} as ${dial.a}; ▶ on ${dial.a} plays it to its end, unless it is set otherwise meanwhile, and waits while neither ${board.the} nor ${canvas.the} is on screen.`],
    ["Words of your own", `go under a picture in its caption, the last of its ${input.many}, and in a note ${canvas.on}, added as any ${node.one} is: type note. Both are said ${board.on} as you write them, a note among the pictures, where the blueprint has it: right after the picture chosen as you add it, if one is, and the keyboard in its box.`],
    [`${first(node.a)} drawn dashed`, `changes no answer: what it gives goes to no picture ${board.on}, so nothing done to it changes one until it is ${wire.done} on the way to one.`],
    ["A picture greyed", "is the last one drawn, kept while it cannot be drawn anew, under why: its data on its way, or a step before it that cannot run, and why, with a button that finds that step."],
    ["Examples", "opens another of the page's blueprints here, or one of yours; ● marks those you changed. It goes, as this help does, at its button pressed again, at its ✕, or at a press anywhere else."],
    [
      "Text",
      `shows the blueprint as text, opened at the line of the ${node.one} chosen, to read, to copy or to write by hand: what is typed there is kept, not applied, when it is put away, until Apply writes it or Throw away lets it go; a press elsewhere leaves it open. Apply writes nothing while a line cannot be read, and says which; it leaves every ${node.one} where it stood, and stands one written anew beside what feeds it; one written into a chain gets a column of its own, what follows it moved a column further on.`,
    ],
    ["Link", "copies a link that opens the blueprint as you left it; one to a blueprint of your own carries its name, and whoever opens it finds it among theirs, under that name."],
    ["The line along the top", `says what was just done, or why it could not be, until the next thing is; and, on its right, what is under the pointer, down to where a filter's numbers run. It stays at the top of the window while any of ${canvas.the} is on screen.`],
    ["Full screen", "gives it the whole window to work in, as Work on it does under fingers; ← Back to the page, or the browser's Back, gives the page back, where you were. ⤢ there hides the browser's own frame too, where it can."],
  ];
  /** The keys, said apart and last, under their name: a reader who came to read a picture and turn a dial needs none of them first. */
  const keys: readonly (readonly [string, string])[] = [
    ["The space bar, or A,", `adds ${node.a}, as ${add} does.`],
    ["F", "fits as much of the blueprint as can be read, as Fit does."],
    ["Shift and drag", `chooses several ${node.many}.`],
    ["Ctrl and the wheel", "zoom, as + and − do."],
    [
      "Delete, or Backspace,",
      `takes what is chosen out, and joins again the chain it stood in: whatever read it reads what fed it, and ${dial.a} that ${dial.done} nothing else goes with it. What stood in no chain, a source or a picture, goes with its ${wire.many}.`,
    ],
    ["Ctrl+Z", "undoes, as Undo does, in a field too: all that was typed into the field at once, or, in a box of several lines, the line being typed, or a paste. Ctrl+Shift+Z, or Ctrl+Y, redoes; on a Mac, ⌘ does what Ctrl does."],
    ["Ctrl+D", "copies what is chosen."],
    ["Ctrl+A", `chooses every ${node.one}.`],
    [`Alt and a click on ${pin.a}`, `lets go of its ${wire.many}; so does dragging ${wire.a} off its ${input.one} into empty space.`],
    ["Escape", `lets go of one thing at a time: a menu or a panel, then a drag or ${pin.a} held, then the keyboard in ${node.a}'s field, then what is chosen, then the browser's full screen ⤢ took, and last the whole window. A browser that keeps Escape to itself gives its full screen back first.`],
  ];
  return {
    /** How to begin, while there is nothing else to say: with a hand; with fingers on a canvas in the page, which scroll the page there, the button over it; and with fingers on the whole window, with taps. */
    begin: {
      hand: `Drag ${pin.a} to ${wire.verb} it; drop ${wire.a} in empty space to add what comes next. ${add}, or the space bar, adds ${node.a}.`,
      fingers: "Tap Work on it to work on it with your fingers.",
      // Two lines of a phone 360 pixels across hold it whole.
      taps: `Tap ${pin.a}, then ${node.a}, to ${wire.verb} them, or drag it for what comes next. Tap ${add} to add one.`,
    },
    /** What an empty canvas says: to a hand, and to fingers. */
    blank: {
      hand: `An empty blueprint. Press ${add}, or the space bar, to add ${node.a}.`,
      fingers: `An empty blueprint. Tap ${add} to add ${node.a}.`,
    },

    // ---- what was just done, said until the next thing is

    kept: "As you left it: your changes are kept in this browser. Reset goes back to the page's own.",
    /** Of the text put away with what was typed into it, not applied. */
    draftKept: "What you typed into the text is kept, not applied: Text shows it again, to apply it or throw it away.",
    /** Over the text opened again with what was typed into it before, and whether the blueprint changed since. */
    draft: (since: boolean) =>
      since ? "What you typed before, not applied yet. The blueprint has changed since: Apply writes this over it, and Throw away shows it as it is now." : "What you typed before, not applied yet: Apply writes it, and Throw away shows the blueprint as it is.",
    /** Under the text, Apply pressed while a line of it cannot be read: the first such line, said over why. */
    notApplied: (line: number) => `Not applied: line ${line} cannot be read. Mend it, or take it out, then Apply.`,
    /** Of one opened again on the same visit to the page, with what was done to it still to be taken back, and whether it is the reader's own, which Reset takes back: one reset is the page's own already. */
    resumed: (own: boolean) => `As you left it: Undo still takes back what you did to it${own ? ", and Reset goes back to the page's own" : ""}.`,
    fromALink: "Opened as a link carried it. Reset goes back to the page's own.",
    opened: (title: string) => `Opened here: ${title}`,
    byAnAgent: "Written by an agent. Undo, or Reset, goes back.",
    /** Of a blueprint an agent wrote that is the one open: nothing was done, and nothing is to be undone. */
    byAnAgentTheSame: "Written by an agent as it already was: nothing changed.",
    backToThePage: "Back to the blueprint as the page wrote it.",
    /** Undo pressed: what it took back, which Redo does again; a step not said in words, only that it was undone. */
    undone: (what: string) => (what ? `Undone: ${what}. Redo does it again.` : "Undone: Redo does it again."),
    /** Redo pressed: what it did again, which Undo takes back. */
    redone: (what: string) => (what ? `Done again: ${what}. Undo takes it back.` : "Done again: Undo takes it back."),
    /**
     * A step done, in words, as Undo names what it would take back and Redo
     * what it would do again, and as the line says what they did: what a
     * reader did, as they would say it, a dial set, a value written, a node
     * added or put in after another, taken out, wired. Short, since it
     * stands in a button's name, and begins in small letters unless it
     * begins with a name, since it follows Undo: or Undone:.
     */
    edit: {
      set: (dial: string, to: string) => `${dial} set to ${to}`,
      /** A value rubbed out, after what its input is called; one that has no name, as a note's words have none, after its node's title alone. */
      cleared: (what: string) => (what ? `${what} cleared` : "cleared"),
      /** Values written on a node: its title, then each as its row shows it. */
      written: (title: string, values: readonly string[]) => `${title}: ${values.join(", ")}`,
      /** A value after what its input is called; where that is nothing, as the row of a note's words says nothing, the value alone, which a name the row never shows would read as the start of. */
      value: (label: string, said: string) => (label ? `${label} ${said}` : said),
      /** A value of several lines, as a table pasted: by how many. */
      lines: (label: string, count: number) => (label ? `${label} of ${count} lines` : `${count} lines`),
      added: (titles: readonly string[]) => (titles.length > 3 ? `${titles.length} ${node.many} added` : `${and(titles)} added`),
      addedFrom: (title: string, from: string) => `${title} added, ${wire.done} ${wire.from} ${from}`,
      addedInto: (title: string, into: string) => `${title} added, ${wire.done} ${wire.into} ${into}`,
      /** A step put into the chain after a node, whatever read that reading it. */
      putAfter: (title: string, after: string) => `${title} put after ${after}`,
      /** A dial put on the board: by its name, and the node it is on, where its name is only what the input it turns is called. */
      dialled: (name: string, on?: string) => (on === undefined ? `${name} put ${board.on}` : `${name} of ${on} put ${board.on}`),
      takenOut: (titles: readonly string[]) => (titles.length > 3 ? `${titles.length} ${node.many} taken out` : `${and(titles)} taken out`),
      wired: (from: string, into: string) => `${from} ${wire.done} ${wire.into} ${into}`,
      /** Wires taken away: the one, by what it went into; more, by how many. */
      unwired: (into: readonly string[]) => (into.length === 1 ? `${wire.one} ${wire.into} ${into[0]} taken away` : `${into.length} ${wire.many} taken away`),
      rewired: (count: number) => `${count} ${wire.many} changed`,
      renamed: (was: string, now: string) => `${was} renamed ${now}`,
      moved: (titles: readonly string[]) => (titles.length > 3 ? `${titles.length} ${node.many} moved` : `${and(titles)} moved`),
      /** Nodes put in another order, which the board shows its pictures in: those that stand elsewhere in it. */
      reordered: (titles: readonly string[]) => (titles.length > 3 ? `${titles.length} ${node.many} put in another order` : `${and(titles)} put in another order`),
      /** Steps whoever made them names better than what changed: a button pressed, or someone else's blueprint. */
      reset: "Reset",
      tidy: "Tidy",
      byAnAgent: "written by an agent",
    },
    /**
     * Whose the blueprint open is, said beside Reset, and what that means,
     * over it: as the page wrote it; the reader's own, kept in their browser;
     * or as a link carried it, which is kept once it is changed.
     */
    whose: {
      page: { said: "the page's own", about: "As the page wrote it." },
      yours: { said: "yours", about: "Yours: changed here, and kept in this browser. Reset goes back to the page's own." },
      link: { said: "from a link", about: "As a link carried it: kept in this browser once you change it. Reset goes back to the page's own." },
      /** A blueprint of the reader's own, which no page wrote, begun here or taken in from a link: theirs from the first, with nothing for Reset to go back to. */
      begun: { said: "yours", about: "Yours: kept in this browser, with nothing of the page's for Reset to go back to. Examples renames it, or throws it away." },
    },
    /** A blueprint of the reader's own: what it is about, under its name, begun or from a link; begun; taken in from a link of someone's own; and thrown away. */
    yours: {
      about: (source: string) => `Yours, begun from ${source}.`,
      linked: "Yours, from a link.",
      begun: (title: string) => `${title}: a blueprint of your own, kept in this browser. Examples lists it among yours, to rename or throw away.`,
      takenIn: (title: string) => `${title}: as a link carried it, a blueprint of your own now, kept in this browser. Examples lists it among yours, to rename or throw away.`,
      thrownAway: (title: string) => `${title} thrown away: this browser keeps nothing of it.`,
    },
    /** A node added: what it is, and the nodes it is wired from — or the input it is wired into, for one that feeds it. */
    added: (what: string, from: readonly string[], into?: string) =>
      from.length > 0 ? `${what} added, ${wire.done} ${wire.from} ${and(from)}.` : into ? `${what} added, ${wire.done} ${wire.into} ${into}.` : `${what} added.`,
    /** A step put into the chain after a node: what it is, what it was put after, and whatever read that, which reads it now. */
    putAfter: (what: string, after: string, readers: readonly string[]) => `${what} put after ${after}: ${and(readers)} now ${readers.length === 1 ? "reads" : "read"} it.`,
    /** A step set beside the chain it would have changed: what it is, what it is wired from, and what reads what it follows as before, since nothing reads it. */
    setBeside: (what: string, after: string, asBefore: readonly string[], also: readonly string[] = []) =>
      `${what} added beside ${after}, ${wire.done} ${wire.from} ${and(["it", ...also])}: nothing reads it yet, and ${and(asBefore)} ${asBefore.length === 1 ? "reads" : "read"} ${after} as before.`,
    /**
     * How is this worked out?, asked under a picture of the board: the node
     * that works it out, chosen — another, whose title is said, or its own,
     * which draws it — and what the picture stands on, lit while it is.
     */
    workedOut: (picture: string, by: string | null) => `${picture} is ${by === null ? `drawn by its own ${node.one}` : `worked out by ${by}`}, lit with what it stands on.`,
    /** How is this worked out?, asked under a picture what it shows is handed nothing by: its own node, chosen to be given it. */
    nothingWorksOut: (picture: string) => `Nothing works out ${picture} yet: ${wire.verb} something ${wire.into} its ${node.one}, chosen ${canvas.on}.`,
    dialled: (name: string) => `${name} is ${board.on} now, as ${dial.a} — and ${canvas.on}, beside the ${node.one} it ${dial.does}.`,
    wired: (from: string, into: string) => `${first(wire.done)}: ${from} ${wire.into} ${into}.`,
    notWired: (why: string) => `Not ${wire.done}: ${why}.`,
    /**
     * An output held, and a box pressed: which of its inputs reads it now,
     * named as a name, since a filter's is called is, a join's left, a
     * chart's x, and what that is, by its title, or by the output, where its
     * node gives several.
     */
    readsNow: (box: string, input: string, from: string) => `${whose(box)} “${input}” now reads ${from}.`,
    /** A box pressed whose every input that takes what is held reads it already. */
    readsAlready: (box: string, input: string, from: string) => `${whose(box)} “${input}” reads ${from} already.`,
    /** Why a box pressed with an output held cannot read it: it takes nothing of what flows out of it. */
    cannotTake: (box: string, what: string) => `${box} cannot take ${what}`,
    /** Some nodes taken away, with their wires, and the dials that went with them, having turned nothing else. */
    takenAway: (what: readonly string[], dials: readonly string[] = []) => {
      const went = dials.length > 0 ? `, and ${and(dials)}, which ${dial.done} nothing else` : "";
      return what.length === 1
        ? `${what[0]} taken away, with its ${wire.many}${went}. Undo brings ${dials.length > 0 ? "them" : "it"} back.`
        : `${what.length} ${node.many} taken away, with their ${wire.many}${went}. Undo brings them back.`;
    },
    /** Some nodes taken out of the chains they stood in, joined again: what they were, for each node that fed one, which read it now in its place, and the dials that went with them, having turned nothing else. */
    takenOut: (what: readonly string[], joined: readonly { readonly from: string; readonly readers: readonly string[] }[], dials: readonly string[] = []) => {
      const one = what.length === 1;
      const went = dials.length > 0 ? `; ${and(dials)}, which ${dial.done} nothing else, went with ${one ? "it" : "them"}` : "";
      return `${one ? what[0] : `${what.length} ${node.many}`} taken out: ${joined.map(({ from, readers }) => `${and(readers)} now ${readers.length === 1 ? "reads" : "read"} ${from}`).join("; ")}${went}. Undo brings ${one && dials.length === 0 ? "it" : "them"} back.`;
    },
    unwired: (into: string) => `The ${wire.one} ${wire.into} ${into} taken away. Undo brings it back.`,
    /**
     * A node's other inputs written again because one was, as its kind says,
     * in its words: what it asked before, which would otherwise go without a
     * word, then what it does now, and any dial set to match. What it asked
     * comes first, since the line of a phone holds some fifty letters of it,
     * with no title under a finger to read the rest in.
     */
    refit: (was: string, now: string, dials: readonly string[] = []) => `Before: ${was}. Now: ${now}${dials.length > 0 ? `; ${and(dials)}` : ""}. Undo brings it back.`,
    /** A dial set to match an input it turns: to a value, or to nothing. */
    dialSet: (name: string, value: string) => (value === "" ? `${name} cleared` : `${name} set to ${value}`),
    /** A node's other inputs not written again, because one of them comes from a node the hand did not touch: a dial that turns other inputs too, which would move with it, or a node no hand turns. */
    leftAsking: (asking: string, from: string, isDial: boolean) =>
      isDial ? `${asking} still asks for what ${from} gives, which ${dial.does} other ${input.many} too: ${dial.verb} it, or Undo.` : `${asking} still asks for what ${from} gives: Undo brings it back.`,
    /** The wires out of an output taken away, which may be several: an output feeds as many inputs as are wired to it. */
    unwiredOut: (from: string, count: number) =>
      count === 1 ? `The ${wire.one} ${wire.outOf} ${from} taken away. Undo brings it back.` : `${count} ${wire.many} ${wire.outOf} ${from} taken away. Undo brings them back.`,
    linkCopied: "A link to this blueprint, as it is now, is copied: whoever opens it sees it so.",

    // ---- what a hand is in the middle of, said while it is

    /**
     * The menu of kinds open: to a hand, whose keyboard is in its search;
     * and to fingers, for whom the menu holds the keyboard, since a phone
     * raises its own over whatever a search is opened on, and which have no
     * Escape: a tap on the search, and a tap anywhere else, are theirs.
     */
    choosing: {
      hand: `Choose ${node.a}, typing to narrow it; Escape closes the menu.`,
      fingers: `Choose ${node.a}, tapping the search to narrow it; a tap elsewhere closes the menu.`,
    },
    /** The menu ＋ Node opens with one node chosen, or a ＋ on a wire out of it, which puts what it adds in after it. */
    choosingAfter: {
      hand: (title: string) => `Choose what comes after ${title}, typing to narrow it; Escape closes the menu.`,
      fingers: (title: string) => `Choose what comes after ${title}, tapping the search to narrow it; a tap elsewhere closes the menu.`,
    },
    /**
     * An output's dot pressed and let go where it came down: held, until a
     * node pressed reads it, or a press anywhere else lets it go — to a
     * hand, and to fingers, which have no Escape.
     */
    holding: {
      hand: (from: string) => `Now press the ${node.one} that should read ${from}; a press elsewhere, or Escape, lets it go.`,
      fingers: (from: string) => `Now tap the ${node.one} that should read ${from}; a tap elsewhere lets it go.`,
    },
    /**
     * A step a press handed what it gives on, held next, so that the press
     * after puts it in the chain: that it reads it now, then what to do,
     * short enough for the two lines of a phone to hold the name it asks for.
     */
    holdingOn: {
      hand: (step: string, from: string) => `${step} reads it now. Now press the ${node.one} that should read ${from}.`,
      fingers: (step: string, from: string) => `${step} reads it now. Now tap the ${node.one} that should read ${from}.`,
    },
    /** A node pressed with more than one input that takes what is held: which, asked at it, each by name, and what each would read in place of; and what the line says meanwhile. */
    which: {
      asked: (box: string, from: string) => `Which ${input.one} of ${box} should read ${from}?`,
      inPlaceOf: (title: string) => `in place of ${title}`,
      hand: (box: string) => `Choose the ${input.one} of ${box} that should read it; Escape lets it go.`,
      fingers: (box: string) => `Tap the ${input.one} of ${box} that should read it; a tap elsewhere lets it go.`,
    },
    /** The menu a wire let go in empty space opens, which lets the wire go as it closes, taking nothing. */
    choosingNext: {
      hand: `Choose what comes next, typing to narrow it; Escape lets the ${wire.one} go.`,
      fingers: `Choose what comes next, tapping the search to narrow it; a tap elsewhere lets the ${wire.one} go.`,
    },
    wireChosen: `${first(wire.a)} chosen: ＋ on it puts ${node.a} in after what it carries; Delete takes it away; or drag its end off the ${input.one} it goes into.`,
    /** A wire chosen out of a dial, which a hand wires into what it turns: no ＋ stands on it, so none is spoken of. */
    dialWireChosen: `${first(wire.a)} chosen: Delete takes it away; or drag its end off the ${input.one} it goes into.`,

    // ---- what is under the pointer

    /** A pin among others: its label, and the node it is on, as the canvas calls them both. */
    pinOf: (name: string, on: string) => `${name} of ${on}`,
    /** What an output looked at is: over its first rows. */
    gives: (from: string, what: string) => `${from} gives ${what}`,
    node: (title: string, summary: string) => `${title}: ${summary}`,
    /** What the data says an input can be: where a filter's numbers run. */
    canBe: (name: string, hint: string) => `${name}: ${hint}.`,
    /** A pin: its name, what flows along it — and what flows now, once the blueprint has run — what dragging it does, or pressing it, and how its input is written. */
    pin: ({ name, type, flowing, side, hint }: { readonly name: string; readonly type: string; readonly flowing?: string; readonly side: "input" | "output"; readonly hint?: string }) =>
      `${name}, ${type}${flowing ? `: ${flowing}` : ""}. ${side === "output" ? `Drag it to ${input.a}, or into empty space for what comes next; or press it, then ${node.a}.` : `Drag ${wire.a} into it, or out of it for what could feed it.`}${hint ? ` ${sentence(hint)}` : ""}`,
    /** A wire: what it carries, and, where the input reads it as something else, as what. */
    carries: (type: string, described: string, readAs?: string) => `${type}: ${described}${readAs ? `, read here as ${readAs}` : ""}`,
    letGoInto: (into: string) => `Let go to ${wire.verb} it ${wire.into} ${into}.`,
    letGo: `Let go on ${pin.a} to ${wire.verb} it, or in empty space to choose what comes next.`,
    notHere: (why: string) => `Not here: ${why}.`,
    /** A dial of the board pointed at: the inputs of the canvas it turns. */
    turns: (name: string, into: readonly string[]) => `${name} ${dial.does} ${into.length > 0 ? and(into) : `nothing yet: ${wire.verb} it ${wire.into} ${input.a}`}. It is lit ${canvas.on}.`,
    /** A picture of the board pointed at: the node it comes from. */
    comesFrom: (picture: string, kind: string) => `${picture} comes from the ${kind} ${node.one} lit ${canvas.on}.`,
    /** The way to the step that holds a picture back pointed at: that step, which the picture does not come from, and the picture. */
    holdsBack: (step: string, picture: string) => `${step} holds ${picture} back: it is the ${node.one} lit ${canvas.on}.`,
    /** The way to how a picture is worked out pointed at: the node pressing it would choose, another than the picture's own, said as what was said once it was pressed. */
    worksOut: (picture: string, by: string) => `${picture} is worked out by ${by}, the ${node.one} lit ${canvas.on}.`,
    /**
     * Why a wire a hand drew cannot be, where the blueprint's own reason names
     * its parts: the rest it says in words that name none. A dial is named as
     * the node it is, where it would be taken for an input, which a wire goes into.
     */
    refused: {
      itself: `${node.a} cannot feed itself`,
      dial: `${dial.asNode ?? dial.a} is ${dial.done} by hand, and takes no ${wire.one}`,
    },
    /** The line at a node's foot, where it names a part of a blueprint: that its kind is not known. */
    foot: {
      unknown: (kind: string) => `there is no kind of ${node.one} called ${kind}`,
    },

    // ---- what could come next, under the canvas

    next: {
      said: "Next:",
      rest: `choose ${node.a}, and what could come after it is offered here.`,
      nothingAfter: (title: string) => `nothing is offered after ${title}.`,
      /** A node whose data, its own or what a node before it reads, is on its way: nothing is offered yet, and the rest will be once it has come. */
      coming: (title: string) => `offered once ${whose(title)} data has come.`,
      take: (kind: string) => `Add it, ${wire.done} ${wire.from} what is chosen: ${kind}`,
      /** A number of the chosen node offered as a picture of its own: one number, large. */
      shown: (what: string) => `${first(board.on)}: ${what}`,
    },

    // ---- the bench's own parts

    bench: {
      add,
      addTitle: `Add ${node.a} (space bar)`,
      tidyTitle: `Tidy the ${node.many}, laid out again as the data flows`,
      canvasLabel: `The blueprint's ${canvas.one}: its ${node.many} and ${wire.many}`,
      /** A dial's own foot, what it is set to said as the board says it: a station by its name, not its code. */
      dialFoot: (value: string) => `${board.on}: ${value}`,
      /** A dial pointed at that has no title of its own. */
      thisDial: `This ${dial.one}`,
      /** Undo's title, and Redo's, at every bench and on the board: what each would take back or do again, where there is something. */
      undo: (what: string) => (what ? `Undo: ${what} (Ctrl+Z)` : "Undo (Ctrl+Z)"),
      redo: (what: string) => (what ? `Redo: ${what} (Ctrl+Shift+Z)` : "Redo (Ctrl+Shift+Z)"),
      /**
       * A ＋ on a wire: what it puts in, after what, and through which of its
       * outputs where it gives several — not on which wire, since what it
       * puts may go on every wire out of that output, or on none.
       */
      plus: (after: string, from?: string) => (from === undefined ? `Put ${node.a} in after ${after}` : `Put ${node.a} in after ${after}, from its ${output.one} ${from}`),
    },
    /** A node on the canvas: its buttons, and what it says when its kind is not known. */
    nodes: {
      rename: `Rename the ${node.one}`,
      promote: `Put it ${board.on}, as ${dial.a}`,
      promoteLabel: (name: string) => `Put ${name} ${board.on} as ${dial.a}`,
      /** The button under the canvas that writes a name for the node chosen alone where its title stands, for a hand that cannot double-click it: what it says, what it is called, by the node's title, and what it does. */
      renameIt: "Rename",
      renameItLabel: (title: string) => `Rename ${title}`,
      renameItTitle: "Give it a name of its own, written where its title stands",
      /** The button under the canvas that takes the node chosen alone out, as Delete does, for a hand that has no Delete key: what it says, what it is called, by the node's title, and what it does. */
      takeOut: "Take out",
      takeOutLabel: (title: string) => `Take out ${title}`,
      takeOutTitle: "Take it out, as Delete does, joining again the chain it stood in; Undo brings it back",
      unknown: (kind: string) => `There is no kind of ${node.one} called ${kind}.`,
    },
    /** The board: what it is, what an empty one says to do, why a picture cannot be painted anew, and its dials' buttons. */
    board: {
      label: `${first(board.the)}: ${dial.many} and pictures`,
      empty: (pictures: readonly string[]) => `The pictures a blueprint paints come here. Add ${node.a} from the shelf called Paint — ${pictures.join(", ")} — and ${wire.verb} a table ${wire.into} it.`,
      /** A picture whose file is on its way, and only then. */
      fetching: "Fetching its data…",
      /** A picture held back by a step before it, however far back, that cannot run: which, by its title, and why, where there is a why. */
      heldBack: (title: string, why: string) => (why === "" ? `Held back: ${title} cannot run` : `Held back: ${title} cannot run — ${why}`),
      /**
       * A picture drawn with no rows: the step before it that left it none,
       * by the rows it was handed on each of its sides — one, a filter's,
       * which kept none of them; two, a join's, which matched none; none
       * where the rows come from, which gave none, or where a reader writes
       * them, who has not yet — and what to do.
       */
      noRows: (title: string, handed: readonly number[], written: boolean) => {
        const [one = 0, other = 0] = handed;
        if (handed.length === 0) return written ? `Nothing to draw: ${title} has no rows yet — write or paste some into it` : `Nothing to draw: ${title} gives no rows — change what it asks for`;
        const kept = handed.length > 1 ? `matches none of the rows it is handed, ${one} on one side and ${other} on the other` : one === 1 ? "does not keep the one row it is handed" : `keeps none of the ${one} rows it is handed`;
        return `Nothing to draw: ${title} ${kept} — change what it asks for`;
      },
      /** The button that takes a reader to that step. */
      find: (title: string) => `Find ${title}`,
      /** The button under every picture that takes a reader to the node that works it out; and its name, which says which picture it is under to whoever hears it. */
      how: "How is this worked out?",
      howOf: (title: string) => `${title}: how is this worked out?`,
      renameDial: `Give the ${dial.one} a name of its own`,
    },
    /**
     * Under the dials, what the last edit did, kept until the next: what was
     * done, as Undo names it, or what Undo or Redo took back or did again;
     * then what it did to the pictures, each figure as it is now and as it
     * was first, which is what a reader turned a dial to see; and the button
     * that takes it back, or does again what Undo took.
     */
    report: {
      done: (what: string) => (what ? sentence(what) : ""),
      undone: (what: string) => (what ? `Undone: ${what}.` : "Undone."),
      redone: (what: string) => (what ? `Done again: ${what}.` : "Done again."),
      /** A figure the edit changed, as it is now, and as it was, where it showed another before. */
      figure: (title: string, now: string, was?: string) => (was === undefined ? `${title}: ${now}.` : `${title}: ${now}, was ${was}.`),
      redrawn: (titles: readonly string[]) => (titles.length > 3 ? `${titles.length} pictures redrawn.` : `${and(titles)} redrawn.`),
      /** Pictures that can no longer be worked out, each of which says why where it stands. */
      stopped: (titles: readonly string[]) => (titles.length > 3 ? `${titles.length} pictures cannot be worked out now.` : `${and(titles)} cannot be worked out now.`),
      /** The edit ran something, and no picture changed: a dial turned that nothing on the way to a picture reads. */
      nothing: `No picture ${board.on} changed.`,
      /** Under a figure the edit changed, what it showed before. */
      was: (figure: string) => `was ${figure}`,
      undo: "↶ Undo",
      redo: "↷ Redo",
    },
    /** The menu a node is added from. */
    menu: {
      label: `Add ${node.a}`,
      search: `Search for ${node.a}…`,
      searchLabel: `Search for a kind of ${node.one}`,
      listLabel: `Kinds of ${node.one}`,
      paints: `paints ${board.on}`,
      turned: `${dial.done} by hand`,
    },
    /** How the blueprint is written as text, said over the text: the line of its language, between words. */
    text: {
      before: `One ${node.one} a line: `,
      line: `name = kind "Title" ${input.one}: value`,
      after: `. A value that names another ${node.one}, or name.${output.one}, is ${wire.a} from it; @ x y says where it stands.`,
    },

    help,
    keys,
    /** The words it says for the parts of a blueprint, for a bench that says more of its own in them. */
    words,
  };
}

/** The workbench's phrasebook, in whichever words it is told for the parts of a blueprint. */
export type WorkbenchSaid = ReturnType<typeof saidIn>;

const own = saidIn(CANVAS);

/**
 * The workbench's phrasebook: what was just done, what a hand is in the
 * middle of, how to begin, what is under the pointer, what could come next,
 * its own parts, and the help. Many of its sentences are said in more than
 * one place — a pin's title on the canvas and the line along its top, the
 * line and the help, Undo's and Redo's titles at every bench — and are said
 * here once, so that the places cannot drift apart, and a test can read
 * them as a reader would. It takes plain facts, names and words, and
 * needs nothing of what a blueprint is. It is not all a bench says: a
 * bench writes what its buttons are called, and their titles, where it
 * makes them, and the help names the same buttons again; of those, only
 * Undo's and Redo's titles are said here, at every bench, and at the
 * canvas ＋ Node and Tidy's title, which name the nodes in a reader's words.
 *
 * Every word it says for a part of a blueprint — node, input, output, pin,
 * wire, dial, canvas, board — comes from one vocabulary: the canvas's own,
 * or, `in` other words a feature brings behind a flag, those; so a sentence
 * written here says whichever words a reader is told without knowing of
 * the flag.
 */
export const workbenchSaid: WorkbenchSaid & { in(words: Vocabulary | undefined): WorkbenchSaid } = {
  ...own,
  in: (words) => (words ? saidIn(words) : own),
};
