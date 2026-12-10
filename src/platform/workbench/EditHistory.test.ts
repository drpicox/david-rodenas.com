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

  it("lets go of the edits under way on Undo and Redo: one made after is a step of its own", () => {
    const history = new EditHistory(0);
    history.push(1, "dial");
    history.undo();
    history.redo();
    history.push(2, "dial");
    expect([history.undo(), history.undo()]).toEqual([1, 0]);
  });
});
