import { describe, expect, it } from "vitest";
import { type KeyedOn, keyCommandOf, type KeyPressed } from "./keyCommandOf";

/** A key as a hand presses it: alone, or with what is held. */
const pressed = (key: string, held: Partial<Omit<KeyPressed, "key">> = {}): KeyPressed => ({ key, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, ...held });
const EVERYWHERE: readonly KeyedOn[] = ["canvas", "control", "field", "panel"];

describe("what a key means on the canvas", () => {
  it("never takes Tab, with Shift or without, wherever it is pressed: the keyboard leaves the canvas as it came, as anywhere on the web", () => {
    for (const on of EVERYWHERE) {
      expect(keyCommandOf(pressed("Tab"), on)).toBeNull();
      expect(keyCommandOf(pressed("Tab", { shiftKey: true }), on)).toBeNull();
    }
  });

  it("opens the menu of kinds on the space bar or on A, and brings the whole blueprint into view on F", () => {
    expect(keyCommandOf(pressed(" "), "canvas")).toBe("add");
    expect(keyCommandOf(pressed("a"), "canvas")).toBe("add");
    expect(keyCommandOf(pressed("A", { shiftKey: true }), "canvas")).toBe("add");
    expect(keyCommandOf(pressed("f"), "canvas")).toBe("fit");
  });

  it("leaves the browser its own keys: Ctrl or Cmd with F finds in the page, and Alt with a letter is the browser's menu", () => {
    expect(keyCommandOf(pressed("f", { ctrlKey: true }), "canvas")).toBeNull();
    expect(keyCommandOf(pressed("f", { metaKey: true }), "canvas")).toBeNull();
    expect(keyCommandOf(pressed("f", { altKey: true }), "canvas")).toBeNull();
    expect(keyCommandOf(pressed("a", { altKey: true }), "canvas")).toBeNull();
  });

  it("takes away what is chosen with Delete or Backspace", () => {
    expect(keyCommandOf(pressed("Delete"), "canvas")).toBe("remove");
    expect(keyCommandOf(pressed("Backspace"), "canvas")).toBe("remove");
  });

  it("undoes with Ctrl or Cmd and Z, and redoes with Shift as well, or with Y", () => {
    expect(keyCommandOf(pressed("z", { ctrlKey: true }), "canvas")).toBe("undo");
    expect(keyCommandOf(pressed("z", { metaKey: true }), "canvas")).toBe("undo");
    expect(keyCommandOf(pressed("Z", { metaKey: true, shiftKey: true }), "canvas")).toBe("redo");
    expect(keyCommandOf(pressed("y", { ctrlKey: true }), "canvas")).toBe("redo");
  });

  it("copies what is chosen with Ctrl or Cmd and D, and chooses every node with Ctrl or Cmd and A", () => {
    expect(keyCommandOf(pressed("d", { ctrlKey: true }), "canvas")).toBe("duplicate");
    expect(keyCommandOf(pressed("d", { metaKey: true }), "canvas")).toBe("duplicate");
    expect(keyCommandOf(pressed("a", { metaKey: true }), "canvas")).toBe("all");
  });

  it("lets go of what is chosen on Escape", () => {
    expect(keyCommandOf(pressed("Escape"), "canvas")).toBe("let-go");
  });

  it("lets go on Escape wherever it is pressed, in a field too, which it leaves before anything else is let go of; but not while a word is being composed, which Escape gives up", () => {
    for (const on of EVERYWHERE) expect(keyCommandOf(pressed("Escape"), on), on).toBe("let-go");
    expect(keyCommandOf(pressed("Escape", { isComposing: true }), "field")).toBeNull();
  });

  it("leaves the space bar to a control inside the canvas, which it presses there as anywhere; the keys no control is worked with mean what they mean on the canvas", () => {
    expect(keyCommandOf(pressed(" "), "control")).toBeNull();
    expect(keyCommandOf(pressed("Enter"), "control")).toBeNull();
    expect(keyCommandOf(pressed("ArrowDown"), "control")).toBeNull();
    expect(keyCommandOf(pressed("Delete"), "control")).toBe("remove");
    expect(keyCommandOf(pressed("z", { ctrlKey: true }), "control")).toBe("undo");
    expect(keyCommandOf(pressed("Escape"), "control")).toBe("let-go");
  });

  it("leaves every key typed into a field to the field but Escape, and Undo and Redo: Delete rubs out, Ctrl+A chooses its words, Ctrl+D is the browser's", () => {
    for (const key of [pressed("a"), pressed(" "), pressed("f"), pressed("Delete"), pressed("Backspace"), pressed("a", { metaKey: true }), pressed("d", { ctrlKey: true })]) expect(keyCommandOf(key, "field")).toBeNull();
  });

  it("undoes with Ctrl or Cmd and Z in a field too, which takes back what was typed there, one step since the field was left; and redoes with Shift as well, or with Y", () => {
    expect(keyCommandOf(pressed("z", { ctrlKey: true }), "field")).toBe("undo");
    expect(keyCommandOf(pressed("z", { metaKey: true }), "field")).toBe("undo");
    expect(keyCommandOf(pressed("Z", { metaKey: true, shiftKey: true }), "field")).toBe("redo");
    expect(keyCommandOf(pressed("y", { ctrlKey: true }), "field")).toBe("redo");
    expect(keyCommandOf(pressed("z", { ctrlKey: true, altKey: true }), "field"), "with Alt, a letter of some keyboards").toBeNull();
  });

  it("leaves every key pressed in a panel open over the canvas to the panel but Escape, Undo too: what Undo would take back stands under it, out of sight, and the text written there is not the blueprint until it is applied", () => {
    for (const key of [pressed("z", { ctrlKey: true }), pressed("z", { metaKey: true, shiftKey: true }), pressed("y", { ctrlKey: true }), pressed("Delete"), pressed("a"), pressed(" "), pressed("d", { metaKey: true })]) expect(keyCommandOf(key, "panel"), key.key).toBeNull();
  });

  it("asks nothing of a key it has no use for", () => {
    for (const key of [pressed("x"), pressed("Enter"), pressed("ArrowLeft"), pressed("1"), pressed(" ", { ctrlKey: true }), pressed("s", { metaKey: true })]) expect(keyCommandOf(key, "canvas")).toBeNull();
  });
});
