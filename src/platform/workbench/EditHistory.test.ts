import { describe, expect, it } from "vitest";
import { EditHistory } from "./EditHistory";

describe("every state a blueprint was in", () => {
  it("steps back and forward through the edits", () => {
    const history = new EditHistory("a");
    history.push("b");
    history.push("c");
    expect(history.undo()).toBe("b");
    expect(history.undo()).toBe("a");
    expect(history.canUndo).toBe(false);
    expect(history.redo()).toBe("b");
    expect(history.now).toBe("b");
  });

  it("forgets what was undone once something new is done", () => {
    const history = new EditHistory("a");
    history.push("b");
    history.undo();
    history.push("c");
    expect(history.canRedo).toBe(false);
    expect(history.undo()).toBe("a");
  });

  it("keeps the edits of one thing as one step until the hand that makes them lets go, however slowly they come; the next is a step of its own", () => {
    const history = new EditHistory(0);
    history.push(1, "dial");
    history.push(2, "dial");
    history.push(3, "dial");
    history.close();
    history.push(4, "dial");
    expect([history.undo(), history.undo(), history.canUndo]).toEqual([3, 0, false]);
  });

  it("keeps edits of another thing, or of nothing in particular, apart", () => {
    const history = new EditHistory(0);
    history.push(1, "dial");
    history.push(2, "other");
    history.push(3);
    history.push(4, "other");
    expect([history.undo(), history.undo(), history.undo(), history.undo()]).toEqual([3, 2, 1, 0]);
  });

  it("takes a state that is the one it is in already as no step, to whoever keeps it: Undo and Redo stay as they were, with nothing to take back that could be seen", () => {
    const sameWords = (one: { said: string }, other: { said: string }) => one.said === other.said;
    const history = new EditHistory({ said: "a" }, sameWords);
    history.push({ said: "a" });
    expect(history.canUndo, "the same, though another object").toBe(false);
    history.push({ said: "b" });
    history.undo();
    history.push({ said: "a" }, "field");
    expect([history.canUndo, history.canRedo, history.now.said]).toEqual([false, true, "a"]);
    expect(history.redo().said).toBe("b");
  });

  it("takes edits of one thing that come back to where they began as no step, and the next edit of it as a step from there", () => {
    const history = new EditHistory("");
    history.push("2", "field");
    history.push("", "field");
    expect([history.canUndo, history.now]).toEqual([false, ""]);
    history.push("3", "field");
    expect([history.undo(), history.canUndo]).toEqual(["", false]);
  });

  it("keeps with each step the words it is said in, worked out from the state before it and the state it made: what Undo would take back, and Redo do again", () => {
    const history = new EditHistory<number>(0, Object.is, (from, to) => `${from} to ${to}`);
    expect([history.undoing, history.redoing], "nothing done yet").toEqual(["", ""]);
    history.push(1);
    history.push(2);
    expect([history.undoing, history.redoing]).toEqual(["1 to 2", ""]);
    history.undo();
    expect([history.undoing, history.redoing]).toEqual(["0 to 1", "1 to 2"]);
    history.undo();
    expect([history.undoing, history.redoing]).toEqual(["", "0 to 1"]);
    history.redo();
    expect([history.undoing, history.redoing]).toEqual(["0 to 1", "1 to 2"]);
  });

  it("says the edits of one thing, made until the hand lets go, as one step, from where they began to where they are", () => {
    const history = new EditHistory<number>(0, Object.is, (from, to) => `${from} to ${to}`);
    history.push(1, "dial");
    history.push(2, "dial");
    history.push(3, "dial");
    expect(history.undoing).toBe("0 to 3");
    history.close();
    history.push(4, "dial");
    expect(history.undoing).toBe("3 to 4");
  });

  it("says a step in the words it is given, where whoever made it knows them better: Reset, a blueprint written by an agent", () => {
    const history = new EditHistory<number>(0, Object.is, (from, to) => `${from} to ${to}`);
    history.push(5);
    history.push(0, undefined, "Reset");
    expect(history.undoing).toBe("Reset");
    history.undo();
    expect([history.undoing, history.redoing]).toEqual(["0 to 5", "Reset"]);
  });

  it("lets go of the edits under way on Undo and Redo: one made after is a step of its own", () => {
    const history = new EditHistory(0);
    history.push(1, "dial");
    history.undo();
    history.redo();
    history.push(2, "dial");
    expect([history.undo(), history.undo()]).toEqual([1, 0]);
  });

  /** What a bench sets the answers of a slider dragged against: where the drag began, not the last of its moves. */
  it("says whether an edit of a thing would be one with the edits under way, until the hand lets go, they come back to where they began, or Undo takes them back", () => {
    const history = new EditHistory(0);
    expect(history.joins("dial")).toBe(false);
    history.push(1, "dial");
    expect([history.joins("dial"), history.joins("other"), history.joins(undefined)]).toEqual([true, false, false]);
    history.close();
    expect(history.joins("dial")).toBe(false);
    history.push(2, "dial");
    history.push(1, "dial");
    expect(history.joins("dial"), "back where they began").toBe(false);
    history.push(3, "dial");
    history.undo();
    expect(history.joins("dial")).toBe(false);
  });
});
