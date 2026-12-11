import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LEGIBLE } from "./LEGIBLE";

/** How tall the line a node's title stands on is drawn, as near as the node is written: the stylesheet's, which the canvas draws its words by. */
function titleLine(): number {
  const sheet = readFileSync(join(__dirname, "../../workbench/browser/workbench.css"), "utf8");
  const node = /\.app \.wb-node \{([^}]*)\}/.exec(sheet)?.[1] ?? "";
  const [, size = "", height = ""] = /font:\s*([\d.]+)px\/([\d.]+)/.exec(node) ?? [];
  return Number(size) * Number(height);
}

describe("the farthest a canvas fitted to its room looks from", () => {
  /**
   * The study of the blueprints measured a box's title by the line it
   * stands on: 11.8 pixels on a desk, where the first example was fitted
   * whole, and 7.7 at 150 %, where browser zoom only made the fit look from
   * further; on a phone, 3.4. Fitted no further than this, a title is never
   * smaller than it was read at on a desk, and browser zoom makes it bigger.
   */
  it("draws a box's title on a line at least 11 pixels tall", () => {
    expect(titleLine(), "the line a title stands on, as near as it is written").toBeGreaterThan(0);
    expect(titleLine() * LEGIBLE).toBeGreaterThanOrEqual(11);
  });
});
