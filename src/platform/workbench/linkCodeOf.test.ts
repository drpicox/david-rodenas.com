import { describe, expect, it } from "vitest";
import { linkCodeOf } from "./linkCodeOf";
import { textOfLinkCode } from "./textOfLinkCode";

describe("a blueprint in a link", () => {
  it("comes back out as it went in, whatever letters it has, in letters a URL keeps as they are", () => {
    const text = 'heat = weather-months "Calor à l\'Observatori" station: D5\nbars table: heat → µg/m³';
    const code = linkCodeOf(text);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(textOfLinkCode(code)).toBe(text);
  });
});
