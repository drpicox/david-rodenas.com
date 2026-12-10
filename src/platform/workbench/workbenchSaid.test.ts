import { describe, expect, it } from "vitest";
import { workbenchSaid } from "./workbenchSaid";

describe("what the workbench says", () => {
  it("of a pin: its name, what flows along it and what flows now, and what dragging it does", () => {
    expect(workbenchSaid.pin({ name: "table", type: "a table", flowing: "5 rows · year, nights", side: "output" })).toBe("table, a table: 5 rows · year, nights. Drag it to an input, or into empty space for what comes next.");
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

  it("of a node added: what it is, and what it is wired from, or into", () => {
    expect(workbenchSaid.added("Bars", ["Days of a kind"])).toBe("Bars added, wired from Days of a kind.");
    expect(workbenchSaid.added("Join", ["Nights", "Hours", "Days"])).toBe("Join added, wired from Nights, Hours and Days.");
    expect(workbenchSaid.added("Dial", [], "place of Nights")).toBe("Dial added, wired into place of Nights.");
    expect(workbenchSaid.added("Nights", [])).toBe("Nights added.");
  });

  it("of what was taken away: what it was, and that Undo brings it back", () => {
    expect(workbenchSaid.takenAway(["Days of a kind"])).toBe("Days of a kind taken away, with its wires. Undo brings it back.");
    expect(workbenchSaid.takenAway(["Nights", "Bars"])).toBe("2 nodes taken away, with their wires. Undo brings them back.");
    expect(workbenchSaid.unwired("place of Nights")).toBe("The wire into place of Nights taken away. Undo brings it back.");
    expect(workbenchSaid.unwiredOut("table of Nights", 1)).toBe("The wire out of table of Nights taken away. Undo brings it back.");
    expect(workbenchSaid.unwiredOut("table of Nights", 2)).toBe("2 wires out of table of Nights taken away. Undo brings them back.");
  });

  it("of a wire made or refused: between what, or why not", () => {
    expect(workbenchSaid.wired("table of Nights", "table of Bars")).toBe("Wired: table of Nights into table of Bars.");
    expect(workbenchSaid.notWired("a table cannot go into value, which takes a number")).toBe("Not wired: a table cannot go into value, which takes a number.");
    expect(workbenchSaid.notHere("a table cannot go into value, which takes a number")).toBe("Not here: a table cannot go into value, which takes a number.");
  });

  it("of how to begin under fingers, with taps: in the page, the button that gives it the whole window, where fingers work on it; there, the button that adds a node, where a hand double-clicks", () => {
    expect(workbenchSaid.begin.fingers).toMatch(/^Tap Work on it\b/);
    for (const said of [workbenchSaid.begin.taps, workbenchSaid.blank.fingers]) {
      expect(said).toContain("Tap ＋ Node");
      expect(said).not.toMatch(/double-click|space bar/i);
    }
  });

  it("in its help, how the whole window is entered and left, what Fit does there, and what Escape lets go of, in the order it does", () => {
    const help = new Map<string, string>(workbenchSaid.help);
    expect(help.get("Full screen")).toMatch(/whole window.*← Back to the page, Escape or the browser's Back/);
    expect(help.get("Drag a node by its title")).toMatch(/F fits it all; on the whole window, as much of it as can be read/);
    expect(help.get("Escape")).toMatch(/one thing at a time: a menu or a panel, then a drag, then the keyboard in a node's field, then what is chosen, then the browser's full screen ⤢ took, and last the whole window/);
    // A browser that keeps Escape to itself, as all but Chrome's kin do, takes its full screen back on the first.
    expect(help.get("Escape")).toMatch(/A browser that keeps Escape to itself gives its full screen back first\.$/);
  });

  it("in its help, that Undo takes back all that was typed into a field at once, and that Ctrl+Z does so in the field itself", () => {
    const help = new Map<string, string>(workbenchSaid.help);
    expect(help.get("Undo, or Ctrl+Z,")).toMatch(/all that was typed into a field at once, Ctrl\+Z in the field too/);
  });

  it("in its help, that what is typed into the text is kept when it is put away, until it is applied or thrown away", () => {
    const help = new Map<string, string>(workbenchSaid.help);
    expect(help.get("Text")).toMatch(/kept, not applied, when it is put away by Escape or Close, until Apply writes it or Throw away lets it go/);
  });

  it("of what could come next: that nothing is chosen, or nothing comes after what is", () => {
    expect(workbenchSaid.next.nothingAfter("Days a year")).toBe("nothing is offered after Days a year.");
    expect(workbenchSaid.next.rest).toMatch(/^choose a node/);
  });
});
