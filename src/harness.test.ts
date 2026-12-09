import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { describe, expect, it } from "vitest";
import { importsOf } from "./features/architecture/importsOf";
import { sourceFileOf } from "./features/architecture/sourceFileOf";

const ROOT = dirname(new URL(".", import.meta.url).pathname.replace(/\/$/, ""));
const HOOKS = ".claude/hooks";

/**
 * The hooks in `.claude/hooks` run in plain node, with nothing to build them:
 * node strips the types from a file of the source, but follows an import only
 * to a file it names whole, `.ts` and all, and the source never names one so.
 * A hook that loads a file needing another file's value fails to load it, and
 * says nothing — the way the note after an edit once fell silent unseen.
 */
describe("the agent's harness", () => {
  it("loads from the source only what plain node can load: files that need nothing of another file of it but types", () => {
    const loaded = readdirSync(join(ROOT, HOOKS))
      .filter((name) => name.endsWith(".mjs"))
      .flatMap((name) => [...readFileSync(join(ROOT, HOOKS, name), "utf8").matchAll(/["'](\.\.\/\.\.\/src\/[^"']+\.ts)["']/g)].map((found) => posix.join(HOOKS, found[1] ?? "")));
    const needing = loaded.flatMap((path) =>
      importsOf(sourceFileOf(readFileSync(join(ROOT, path), "utf8")))
        .filter(({ specifier, typeOnly }) => specifier.startsWith(".") && !typeOnly)
        .map(({ specifier }) => `${path} needs ${specifier}`),
    );
    expect(loaded.length).toBeGreaterThan(0);
    expect(needing).toEqual([]);
  });
});
