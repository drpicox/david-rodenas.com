// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { titled } from "./titled";

describe("a control's name, said over it and read aloud", () => {
  it("is written over it and as what a reader of the screen hears, and only where it changed: drawn again, nothing is heard to change", () => {
    const button = document.createElement("button");
    titled(button, "Undo: Station set to el Raval (Ctrl+Z)");
    expect([button.title, button.getAttribute("aria-label")]).toEqual(["Undo: Station set to el Raval (Ctrl+Z)", "Undo: Station set to el Raval (Ctrl+Z)"]);
    const watching = new MutationObserver(() => {});
    watching.observe(button, { attributes: true });
    titled(button, "Undo: Station set to el Raval (Ctrl+Z)");
    expect(watching.takeRecords(), "the same name again").toEqual([]);
    titled(button, "Undo (Ctrl+Z)");
    expect([button.title, button.getAttribute("aria-label")]).toEqual(["Undo (Ctrl+Z)", "Undo (Ctrl+Z)"]);
  });

  it("is written as what a reader of the screen hears where only the words over it were already the name", () => {
    const button = document.createElement("button");
    button.title = "Undo (Ctrl+Z)";
    button.setAttribute("aria-label", "Undo");
    titled(button, "Undo (Ctrl+Z)");
    expect(button.getAttribute("aria-label")).toBe("Undo (Ctrl+Z)");
  });
});
