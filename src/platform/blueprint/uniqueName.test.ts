import { describe, expect, it } from "vitest";
import { uniqueName } from "./uniqueName";

describe("a name nobody has yet", () => {
  it("is the one wanted, where nobody has it", () => {
    expect(uniqueName("bars", new Set(["trend", "bars-2"]))).toBe("bars");
  });

  it("is the one wanted with a number, from 2 on, the first nobody has", () => {
    expect(uniqueName("bars", new Set(["bars"]))).toBe("bars-2");
    expect(uniqueName("bars", new Set(["bars", "bars-2", "bars-4"]))).toBe("bars-3");
  });

  /** A column a join brings beside one of the same name is tx2; a blueprint a reader begins beside one of the same name, Nights 2. */
  it("puts what it is asked to between the name and its number", () => {
    expect(uniqueName("tx", new Set(["tx"]), "")).toBe("tx2");
    expect(uniqueName("Nights", new Set(["Nights", "Nights 2"]), " ")).toBe("Nights 3");
  });
});
