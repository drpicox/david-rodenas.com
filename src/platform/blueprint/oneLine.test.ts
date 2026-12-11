import { describe, expect, it } from "vitest";
import { oneLine } from "./oneLine";

describe("words written on several lines, said on one", () => {
  it("puts a space where each line ended, and only one, however much room stood around it", () => {
    expect(oneLine("Faint: not measured whole.\nThe line: the whole years.")).toBe("Faint: not measured whole. The line: the whole years.");
    expect(oneLine("Faint:  \r\n\n  not measured whole.")).toBe("Faint: not measured whole.");
  });

  it("leaves words of one line as they were written, the room in them and around them too", () => {
    expect(oneLine(" Made up:  two more each year. ")).toBe(" Made up:  two more each year. ");
  });
});
