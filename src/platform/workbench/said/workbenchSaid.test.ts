import { describe, expect, it } from "vitest";
import type { Vocabulary } from "../../plugin/Vocabulary";
import { workbenchSaid } from "./workbenchSaid";

/** Other words for the parts of a blueprint, as a feature may bring them. */
const BOXES: Vocabulary = {
  node: { a: "a box", one: "box", many: "boxes" },
  input: { a: "a setting", one: "setting", many: "settings" },
  output: { a: "an answer", one: "answer", many: "answers" },
  pin: { a: "a dot", one: "dot", many: "dots" },
  wire: { a: "a connection", one: "connection", many: "connections", verb: "connect", done: "connected", from: "to", into: "to", outOf: "from" },
  dial: { a: "a setting", one: "setting", many: "settings", verb: "change", does: "sets", done: "set", asNode: "a Setting box" },
  canvas: { one: "drawing", the: "the drawing", on: "in the drawing" },
  board: { one: "answers", the: "the answers", on: "among the answers" },
  plainTitles: true,
};

describe("what the workbench says", () => {
  it("says which words it speaks for the parts of a blueprint, for a bench that says more of its own in them: the canvas's, or those it is told", () => {
    expect([workbenchSaid.words.node.many, workbenchSaid.words.wire.many, workbenchSaid.words.board.on]).toEqual(["nodes", "wires", "on the board"]);
    expect(workbenchSaid.in(BOXES).words).toBe(BOXES);
  });

  it("of a pin: its name, what flows along it and what flows now, and what dragging it does", () => {
    expect(workbenchSaid.pin({ name: "table", type: "a table", flowing: "5 rows · year, nights", side: "output" })).toBe("table, a table: 5 rows · year, nights. Drag it to an input, or into empty space for what comes next; or press it, then a node.");
    expect(workbenchSaid.pin({ name: "from", type: "a number", side: "input", hint: "the first year counted" })).toBe("from, a number. Drag a wire into it, or out of it for what could feed it. The first year counted.");
  });

  it("of a pin, among others: its label and the node it is on; and of an output looked at, what it is", () => {
    expect(workbenchSaid.pinOf("height", "Days a year")).toBe("height of Days a year");
    expect(workbenchSaid.gives("Days of a kind", "table")).toBe("Days of a kind gives table");
  });

  it("of a wire: what it carries, and, where the input reads it as something else, as what", () => {
    expect(workbenchSaid.carries("a table", "5 rows · year, nights")).toBe("a table: 5 rows · year, nights");
    expect(workbenchSaid.carries("a graph", "4 nodes", "a table")).toBe("a graph: 4 nodes, read here as a table");
  });

  it("of a dial: what it turns, or that it turns nothing yet", () => {
    expect(workbenchSaid.turns("Place", ["place of Nights", "place of Days"])).toBe("Place turns place of Nights and place of Days. It is lit on the canvas.");
    expect(workbenchSaid.turns("Place", [])).toBe("Place turns nothing yet: wire it into an input. It is lit on the canvas.");
  });

  it("of the way to a step that holds a picture back: which step, the picture it holds back, and that the step is lit — never that the picture comes from it", () => {
    expect(workbenchSaid.holdsBack("Trend", "Each decade")).toBe("Trend holds Each decade back: it is the node lit on the canvas.");
    expect(workbenchSaid.in(BOXES).holdsBack("Straight-line trend", "Each decade")).toBe("Straight-line trend holds Each decade back: it is the box lit in the drawing.");
  });

  it("of a node added: what it is, and what it is wired from, or into", () => {
    expect(workbenchSaid.added("Bars", ["Days of a kind"])).toBe("Bars added, wired from Days of a kind.");
    expect(workbenchSaid.added("Join", ["Nights", "Hours", "Days"])).toBe("Join added, wired from Nights, Hours and Days.");
    expect(workbenchSaid.added("Dial", [], "place of Nights")).toBe("Dial added, wired into place of Nights.");
    expect(workbenchSaid.added("Nights", [])).toBe("Nights added.");
  });

  it("of a step set beside the chain it would have changed: that nothing reads it yet, and what reads what it follows as before", () => {
    expect(workbenchSaid.setBeside("Group", "Nights", ["Bars", "Trend"])).toBe("Group added beside Nights, wired from it: nothing reads it yet, and Bars and Trend read Nights as before.");
    expect(workbenchSaid.setBeside("Join", "Nights", ["Bars"], ["Hours"])).toBe("Join added beside Nights, wired from it and Hours: nothing reads it yet, and Bars reads Nights as before.");
    expect(workbenchSaid.in(BOXES).setBeside("Group rows", "Nights", ["Bar chart", "Straight-line trend"])).toBe(
      "Group rows added beside Nights, connected to it: nothing reads it yet, and Bar chart and Straight-line trend read Nights as before.",
    );
  });

  it("of what was taken away: what it was, and that Undo brings it back", () => {
    expect(workbenchSaid.takenAway(["Days of a kind"])).toBe("Days of a kind taken away, with its wires. Undo brings it back.");
    expect(workbenchSaid.takenAway(["Nights", "Bars"])).toBe("2 nodes taken away, with their wires. Undo brings them back.");
    expect(workbenchSaid.unwired("place of Nights")).toBe("The wire into place of Nights taken away. Undo brings it back.");
    expect(workbenchSaid.unwiredOut("table of Nights", 1)).toBe("The wire out of table of Nights taken away. Undo brings it back.");
    expect(workbenchSaid.unwiredOut("table of Nights", 2)).toBe("2 wires out of table of Nights taken away. Undo brings them back.");
  });

  it("of what was taken out of a chain, joined again: what it was, and which reads what now in its place", () => {
    expect(workbenchSaid.takenOut(["Keep rows"], [{ from: "A year a row", readers: ["The season's mean night", "Trend"] }])).toBe("Keep rows taken out: The season's mean night and Trend now read A year a row. Undo brings it back.");
    expect(workbenchSaid.takenOut(["Keep rows", "Sort rows"], [{ from: "Nights", readers: ["Bars"] }, { from: "Days", readers: ["Lines"] }])).toBe("2 nodes taken out: Bars now reads Nights; Lines now reads Days. Undo brings them back.");
    expect(workbenchSaid.in(BOXES).takenOut(["Keep rows", "Sort rows"], [{ from: "Nights", readers: ["Bars"] }])).toBe("2 boxes taken out: Bars now reads Nights. Undo brings them back.");
  });

  it("of what was taken out, or away, with the dials that turned nothing else, which went with it: each named", () => {
    expect(workbenchSaid.takenOut(["Only one season"], [{ from: "Weather by month", readers: ["Only the months measured whole"] }], ["Season"])).toBe(
      "Only one season taken out: Only the months measured whole now reads Weather by month; Season, which turned nothing else, went with it. Undo brings them back.",
    );
    expect(workbenchSaid.takenOut(["Keep rows", "Sort rows"], [{ from: "Nights", readers: ["Bars"] }], ["From", "To"])).toBe("2 nodes taken out: Bars now reads Nights; From and To, which turned nothing else, went with them. Undo brings them back.");
    expect(workbenchSaid.takenAway(["Weather days"], ["Station", "Kind of day"])).toBe("Weather days taken away, with its wires, and Station and Kind of day, which turned nothing else. Undo brings them back.");
    expect(workbenchSaid.takenAway(["Nights", "Bars"], ["From"])).toBe("2 nodes taken away, with their wires, and From, which turned nothing else. Undo brings them back.");
    expect(workbenchSaid.in(BOXES).takenOut(["Only one season"], [{ from: "Weather by month", readers: ["Only the months measured whole"] }], ["Season"])).toBe(
      "Only one season taken out: Only the months measured whole now reads Weather by month; Season, which set nothing else, went with it. Undo brings them back.",
    );
    expect(workbenchSaid.in(BOXES).takenAway(["Weather days"], ["Station"])).toBe("Weather days taken away, with its connections, and Station, which set nothing else. Undo brings them back.");
  });

  /**
   * A filter's inputs are called column, is and value, a join's left and
   * right, a chart's x: said bare, Station pressed into Only the whole years'
   * is said Only the whole years' is now reads Station, which the review of
   * the two presses could not read as a sentence.
   */
  it("of a box pressed with an output held: which input of it reads it, the input's name marked as a name, whatever word it is", () => {
    expect(workbenchSaid.readsNow("Only the whole years", "is", "Station")).toBe("Only the whole years' “is” now reads Station.");
    expect(workbenchSaid.readsNow("Trend", "table", "Days of a kind")).toBe("Trend's “table” now reads Days of a kind.");
    expect(workbenchSaid.readsAlready("Bars", "x", "Station")).toBe("Bars' “x” reads Station already.");
  });

  it("of a wire made or refused: between what, or why not", () => {
    expect(workbenchSaid.wired("table of Nights", "table of Bars")).toBe("Wired: table of Nights into table of Bars.");
    expect(workbenchSaid.notWired("a table cannot go into value, which takes a number")).toBe("Not wired: a table cannot go into value, which takes a number.");
    expect(workbenchSaid.notHere("a table cannot go into value, which takes a number")).toBe("Not here: a table cannot go into value, which takes a number.");
  });

  it("of how to begin under fingers, with taps: in the page, the button that gives it the whole window, where fingers work on it; there, the button that adds a node, which a hand presses, or the space bar, as it says", () => {
    expect([workbenchSaid.begin.hand, workbenchSaid.blank.hand]).toEqual([
      "Drag a pin to wire it; drop a wire in empty space to add what comes next. ＋ Node, or the space bar, adds a node.",
      "An empty blueprint. Press ＋ Node, or the space bar, to add a node.",
    ]);
    expect(workbenchSaid.begin.fingers).toMatch(/^Tap Work on it\b/);
    for (const said of [workbenchSaid.begin.taps, workbenchSaid.blank.fingers]) {
      expect(said).toContain("Tap ＋ Node");
      expect(said).not.toMatch(/double-click|space bar/i);
    }
  });

  /** What the study of the blueprints found: the page and the help taught the desktop editor first, its keys among its first lines, to a reader who came to read a picture and turn a dial. */
  it("in its help, first how a blueprint is read and changed — a dial turned, how a picture is worked out, the next step put in, Undo, New — and the keys last, apart, which no line before them names", () => {
    expect(workbenchSaid.help.slice(0, 5).map(([what]) => what)).toEqual(["Turn a dial on the board", "How is this worked out?", "Choose a node", "Undo", "New"]);
    expect(workbenchSaid.in(BOXES).help.slice(0, 5).map(([what]) => what)).toEqual(["Change a setting among the answers", "How is this worked out?", "Choose a box", "Undo", "New"]);
    const naming = /Ctrl|⌘|Shift|\bAlt\b|space bar|Escape|Delete|Backspace|\bF\b|\bTab\b/;
    expect(workbenchSaid.help.filter(([what, said]) => naming.test(`${what} ${said}`)).map(([what]) => what)).toEqual([]);
    expect(workbenchSaid.keys.map(([key]) => key)).toEqual(["The space bar, or A,", "F", "Shift and drag", "Ctrl and the wheel", "Delete, or Backspace,", "Ctrl+Z", "Ctrl+D", "Ctrl+A", "Alt and a click on a pin", "Escape"]);
  });

  /** What the review of the help in its new order found: ＋ Node's line said "which either puts in", the space bar it once stood with gone to the keys. */
  it("in its help, what ＋ Node does, in words that each say something, as the kinds of node are called by either words", () => {
    expect(new Map<string, string>(workbenchSaid.help).get("＋ Node")).toBe("to add any node, which it puts in after the one chosen, as what comes next is, unless that is a picture or a dial: type what it is called, or what it does in your own words — filter, chart, average.");
    expect(new Map<string, string>(workbenchSaid.in(BOXES).help).get("＋ Box")).toBe("to add any box, which it puts in after the one chosen, as what comes next is, unless that is a picture or a Setting box: type what it is called, or what it does in your own words — filter, chart, average.");
  });

  /** What the review of the number pressed found: the help said only the button under a picture asks how it is worked out, where a press on its figure does too. */
  it("in its help, that a press on a figure asks how it is worked out, as the button under its picture does", () => {
    expect(new Map<string, string>(workbenchSaid.help).get("How is this worked out?")).toMatch(/^under a picture on the board, as a press on its figure does, chooses the node that works it out/);
    expect(new Map<string, string>(workbenchSaid.in(BOXES).help).get("How is this worked out?")).toMatch(/^under a picture among the answers, as a press on its figure does, chooses the box that works it out/);
  });

  it("in its help, what a dial turned does, and what is said under the dials of what the last thing done did, until the next", () => {
    expect(new Map<string, string>(workbenchSaid.help).get("Turn a dial on the board")).toBe(
      "and the pictures are drawn again with the value chosen. Under the dials is what the last thing done did, until the next: each figure it changed, as it is now and as it was, then the pictures drawn again. A tag that says changed marks each node on the canvas and each picture whose answer it changed, and a figure it changed says under it what it was. ↶ Undo there takes it back, and Redo, there in its place, does it again.",
    );
  });

  it("in its help, how the whole window is entered and left, where + and − and Fit are and what Fit does, there as in the page, and, among the keys, what Escape lets go of, in the order it does", () => {
    const help = new Map<string, string>(workbenchSaid.help);
    const keys = new Map<string, string>(workbenchSaid.keys);
    expect(help.get("Full screen")).toMatch(/whole window.*← Back to the page, or the browser's Back, gives the page back/);
    expect(help.get("Drag a node by its title")).toMatch(/\+ and − at the foot of the canvas come nearer and go further, and a double-click, or two taps, comes nearer where it lands; Fit, under them, fits as much of it as can be read, from where its data comes in, or around what is chosen, in the page as on the whole window, so that a browser zoomed in draws it bigger/);
    expect([keys.get("F"), keys.get("Ctrl and the wheel")]).toEqual(["fits as much of the blueprint as can be read, as Fit does.", "zoom, as + and − do."]);
    expect(keys.get("Escape")).toMatch(/one thing at a time: a menu or a panel, then a drag or a pin held, then the keyboard in a node's field, then what is chosen, then the browser's full screen ⤢ took, and last the whole window/);
    // A browser that keeps Escape to itself, as all but Chrome's kin do, takes its full screen back on the first.
    expect(keys.get("Escape")).toMatch(/A browser that keeps Escape to itself gives its full screen back first\.$/);
  });

  it("in its help, that Undo takes back all that was typed into a field at once, or a line at a time and a paste at a time in a box of several lines, and, among the keys, that Ctrl+Z does so in the field itself", () => {
    expect(new Map<string, string>(workbenchSaid.help).get("Undo")).toMatch(/All that was typed into a field at once is one thing, taken back whole, even with the keyboard still in the field; in a box of several lines, each line typed is one, and each paste\./);
    expect(new Map<string, string>(workbenchSaid.keys).get("Ctrl+Z")).toMatch(/in a field too: all that was typed into the field at once, or, in a box of several lines, the line being typed, or a paste\./);
  });

  it("among the keys, that Delete takes what is chosen out of the chain it stood in, joined again, and with it a dial that turned nothing else", () => {
    expect(new Map<string, string>(workbenchSaid.keys).get("Delete, or Backspace,")).toMatch(/^takes what is chosen out, and joins again the chain it stood in: whatever read it reads what fed it, and a dial that turned nothing else goes with it\./);
    expect(new Map<string, string>(workbenchSaid.in(BOXES).keys).get("Delete, or Backspace,")).toMatch(/whatever read it reads what fed it, and a setting that set nothing else goes with it\./);
  });

  /** What the review of the ＋ on a wire found: a ＋ that said on the wire into Trend set what it put beside, on no wire, where it would change Trend at once. */
  it("of a ＋ on a wire: what it puts in after what, and through which output where there are several, in the canvas's words and in others, never on which wire, which what it puts may not go on; and of a wire chosen, that ＋ on it puts a node in after what it carries", () => {
    expect(workbenchSaid.bench.plus("A year a row")).toBe("Put a node in after A year a row");
    expect(workbenchSaid.bench.plus("Trend", "for each ten")).toBe("Put a node in after Trend, from its output for each ten");
    expect(workbenchSaid.in(BOXES).bench.plus("Straight-line trend", "for each ten")).toBe("Put a box in after Straight-line trend, from its answer for each ten");
    expect(workbenchSaid.wireChosen).toBe("A wire chosen: ＋ on it puts a node in after what it carries; Delete takes it away; or drag its end off the input it goes into.");
    expect(workbenchSaid.in(BOXES).wireChosen).toBe("A connection chosen: ＋ on it puts a box in after what it carries; Delete takes it away; or drag its end off the setting it goes into.");
  });

  /** What the review of the ＋ found: a dial's wire chosen, the line promised a ＋ on it, where none stands. */
  it("of a wire chosen out of a dial, on which no ＋ stands, only what can be done to it", () => {
    expect(workbenchSaid.dialWireChosen).toBe("A wire chosen: Delete takes it away; or drag its end off the input it goes into.");
    expect(workbenchSaid.in(BOXES).dialWireChosen).toBe("A connection chosen: Delete takes it away; or drag its end off the setting it goes into.");
  });

  it("in its help, that a ＋ on a wire puts a node in after what it carries, where it stands, what it offers, and where what is taken goes", () => {
    const help = new Map<string, string>(workbenchSaid.help);
    expect(help.get("＋ on a wire")).toBe(
      "puts a node in after what the wire carries, offering only what takes that. It stands halfway along every wire out of the node chosen, along the wire chosen and along a wire pointed at, but on none out of a dial, which is wired by hand into what it turns; on a phone, only once Work on it has given the blueprint the whole window. A step that changes nothing yet, a filter keeping every row, goes into the chain, and whatever read what the wire carries reads it; anything else stands beside it, wired from the same place, and the line along the top says that nothing reads it yet.",
    );
    expect([...help.keys()].indexOf("＋ on a wire"), "next to what a wire is").toBe([...help.keys()].indexOf("A wire") + 1);
    expect(new Map<string, string>(workbenchSaid.in(BOXES).help).get("＋ on a connection")).toMatch(/^puts a box in after what the connection carries.*, but on none from a setting, which is connected by hand to what it sets; /);
  });

  it("in its help, what a node drawn dashed is: one on the way to no picture of the board, which nothing done to it changes", () => {
    expect(new Map<string, string>(workbenchSaid.help).get("A node drawn dashed")).toBe("changes no answer: what it gives goes to no picture on the board, so nothing done to it changes one until it is wired on the way to one.");
    expect(new Map<string, string>(workbenchSaid.in(BOXES).help).get("A box drawn dashed")).toMatch(/^changes no answer: what it gives goes to no picture among the answers/);
  });

  it("in its help, that what is typed into the text is kept when it is put away, until it is applied or thrown away", () => {
    const help = new Map<string, string>(workbenchSaid.help);
    expect(help.get("Text")).toMatch(/kept, not applied, when it is put away, until Apply writes it or Throw away lets it go; a press elsewhere leaves it open/);
  });

  it("of what could come next: that nothing is chosen, or nothing comes after what is, or that it will once the data on its way has come", () => {
    expect(workbenchSaid.next.nothingAfter("Days a year")).toBe("nothing is offered after Days a year.");
    expect(workbenchSaid.next.coming("Days of a kind")).toBe("offered once Days of a kind's data has come.");
    expect(workbenchSaid.next.coming("Bars")).toBe("offered once Bars' data has come.");
    expect(workbenchSaid.next.rest).toMatch(/^choose a node/);
  });

  it("of the bench's own parts: the button that adds a node, the canvas, the board, the menu, a node's buttons and the text", () => {
    expect([workbenchSaid.bench.add, workbenchSaid.bench.addTitle, workbenchSaid.bench.tidyTitle, workbenchSaid.bench.canvasLabel]).toEqual(["＋ Node", "Add a node (space bar)", "Tidy the nodes, laid out again as the data flows", "The blueprint's canvas: its nodes and wires"]);
    expect([workbenchSaid.bench.dialFoot("Girona"), workbenchSaid.bench.thisDial]).toEqual(["on the board: Girona", "This dial"]);
    expect(workbenchSaid.board.label).toBe("The board: dials and pictures");
    expect(workbenchSaid.board.empty(["Bars", "Lines", "Scatter"])).toBe("The pictures a blueprint paints come here. Add a node from the shelf called Paint — Bars, Lines, Scatter — and wire a table into it.");
    expect([workbenchSaid.board.fetching, workbenchSaid.board.heldBack("Trend", "a trend needs tn for at least two different years, and has none"), workbenchSaid.board.heldBack("Trend", ""), workbenchSaid.board.find("Trend")]).toEqual(["Fetching its data…", "Held back: Trend cannot run — a trend needs tn for at least two different years, and has none", "Held back: Trend cannot run", "Find Trend"]);
    expect(workbenchSaid.menu).toEqual({ label: "Add a node", search: "Search for a node…", searchLabel: "Search for a kind of node", listLabel: "Kinds of node", paints: "paints on the board", turned: "turned by hand" });
    expect([workbenchSaid.nodes.rename, workbenchSaid.nodes.promote, workbenchSaid.nodes.promoteLabel("place"), workbenchSaid.nodes.unknown("weather")]).toEqual(["Rename the node", "Put it on the board, as a dial", "Put place on the board as a dial", "There is no kind of node called weather."]);
    expect(Object.values(workbenchSaid.text).join("")).toBe('One node a line: name = kind "Title" input: value. A value that names another node, or name.output, is a wire from it; @ x y says where it stands.');
    expect(workbenchSaid.next.shown("for each ten")).toBe("On the board: for each ten");
  });

  it("in other words for the parts of a blueprint, says those wherever it says node, pin and wire; in none, its own", () => {
    const said = workbenchSaid.in(BOXES);
    expect(said.begin.hand).toBe("Drag a dot to connect it; drop a connection in empty space to add what comes next. ＋ Box, or the space bar, adds a box.");
    expect(said.begin.taps).toBe("Tap a dot, then a box, to connect them, or drag it for what comes next. Tap ＋ Box to add one.");
    expect(said.added("Bar chart", ["Nights"])).toBe("Bar chart added, connected to Nights.");
    expect(said.added("Setting", [], "place of Nights")).toBe("Setting added, connected to place of Nights.");
    expect(said.wired("table of Nights", "table of Bar chart")).toBe("Connected: table of Nights to table of Bar chart.");
    expect(said.dialled("place")).toBe("place is among the answers now, as a setting — and in the drawing, beside the box it sets.");
    expect(said.takenAway(["Nights", "Bars"])).toBe("2 boxes taken away, with their connections. Undo brings them back.");
    expect(said.unwiredOut("table of Nights", 2)).toBe("2 connections from table of Nights taken away. Undo brings them back.");
    expect(said.leftAsking("Nights", "Place", true)).toBe("Nights still asks for what Place gives, which sets other settings too: change it, or Undo.");
    expect(said.turns("Place", [])).toBe("Place sets nothing yet: connect it to a setting. It is lit in the drawing.");
    expect(said.refused.dial, "a dial, among settings that take a wire, by what it is").toBe("a Setting box is set by hand, and takes no connection");
    expect(workbenchSaid.in({ ...BOXES, dial: { ...BOXES.dial, asNode: undefined } }).refused.dial, "by its own name, where it is not called another").toBe("a setting is set by hand, and takes no connection");
    expect(workbenchSaid.refused.dial).toBe("a dial is turned by hand, and takes no wire");
    expect(said.next.shown("for each ten")).toBe("Among the answers: for each ten");
    expect(new Map(said.help).get("◉ beside a value")).toBe("puts it among the answers as a setting; ▶ on a setting plays it to its end, unless it is set otherwise meanwhile, and waits while neither the answers nor the drawing is on screen.");
    expect(new Map(said.help).get("Change a setting among the answers"), "what the last edit changed marked by no name a dot has").toBe(
      "and the pictures are drawn again with the value chosen. Under the settings is what the last thing done did, until the next: each figure it changed, as it is now and as it was, then the pictures drawn again. A tag that says changed marks each box in the drawing and each picture whose answer it changed, and a figure it changed says under it what it was. ↶ Undo there takes it back, and Redo, there in its place, does it again.",
    );
    expect(new Map(said.help).get("A connection")).toBe("goes from an answer, on the right of a box, to a setting on the left of another, of the same colour: a table to a table, a number to a number. While one is dragged, the dots it fits are lit; pointed at, it says what it carries.");
    expect(workbenchSaid.in(undefined)).toEqual({ ...workbenchSaid, in: undefined });
  });
});
