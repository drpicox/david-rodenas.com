import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { blueprintKitOf } from "../platform/plugin/blueprintKitOf";
import { OpenBlueprint } from "../platform/workbench/OpenBlueprint";
import { allFeatures } from "./allFeatures";

const ROOT = new URL("../..", import.meta.url).pathname;
const read = (path: string) => readFileSync(join(ROOT, "public", path), "utf8");
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const kit = blueprintKitOf(allFeatures);

/**
 * What New promises, held of every source the site's kit offers, a source on
 * trial with its flag on, run on the files the site serves: the blueprint
 * begun from it opens with a picture of what the source gave, drawn. The
 * review of New found Barcelona since 1780 opening with bars that could not
 * be drawn, 246 years being too many, and their red why where the answer was
 * to be, with nothing to undo.
 */
describe("a blueprint begun with New from any source of the site", () => {
  it("opens with a picture of what the source gave, drawn", async () => {
    const sources = [...kit.kinds.values()].filter((kind) => kind.role === "source");
    for (const source of sources) {
      const open = new OpenBlueprint({ kit, files: { read, listen: () => () => {} }, examples: [], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {}, isOn: () => true }, () => {}, { positions: false });
      open.wake();
      open.begin(source.name);
      const ran = () => open.cards().length > 0 && open.cards().every((card) => card.painting !== undefined || card.problem !== undefined);
      for (let tries = 0; tries < 200 && !ran(); tries += 1) await settle();
      const shown = open.cards().map((card) => `${card.title}: ${card.painting ? "drawn" : (card.problem ?? "not drawn")}`);
      expect(shown, source.title).toEqual([expect.stringMatching(/: drawn$/)]);
      open.stop();
    }
    expect(sources.map((source) => source.title), "Barcelona since 1780 among them").toContain("Barcelona since 1780");
  }, 60_000);
});
