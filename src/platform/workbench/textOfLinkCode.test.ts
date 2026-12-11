import { describe, expect, it } from "vitest";
import { textOfLinkCode } from "./textOfLinkCode";

describe("a blueprint in a link", () => {
  it("is nothing when the link carries something else", () => {
    expect(textOfLinkCode("%%%")).toBeNull();
    expect(textOfLinkCode("_w")).toBeNull();
  });
});
