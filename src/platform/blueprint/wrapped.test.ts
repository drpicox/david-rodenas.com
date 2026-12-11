import { describe, expect, it } from "vitest";
import { wrapped } from "./wrapped";

describe("words wrapped to lines of about so many letters", () => {
  it("puts as many words on a line as it has room for, and the next on the next", () => {
    expect(wrapped("Turn the station and see the line move", 16)).toEqual(["Turn the station", "and see the line", "move"]);
  });

  it("keeps the lines they were written on, and a word longer than a line on a line of its own, whole", () => {
    expect(wrapped("Read me.\nUnbelievably-long-words stand whole", 10)).toEqual(["Read me.", "Unbelievably-long-words", "stand", "whole"]);
  });
});
