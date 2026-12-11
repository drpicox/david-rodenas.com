import { describe, expect, it } from "vitest";
import { coreTypes } from "./coreTypes";
import { fits } from "./fits";
import { kitOf } from "./kitOf";

describe("whether a wire can be drawn", () => {
  const kit = kitOf([], coreTypes);

  it("lets what flows go where its type fits: the same type, one it can become, or a dial into a number", () => {
    expect(fits(kit, "table", "table")).toBe(true);
    expect(fits(kit, "value", "number")).toBe(true);
    expect(fits(kit, "table", "number")).toBe(false);
  });
});
