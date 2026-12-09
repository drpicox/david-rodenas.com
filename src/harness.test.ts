import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const HOOKS = fileURLToPath(new URL("../.claude/hooks/", import.meta.url));

/** Each file the hooks load from the source, as they name it: from the hook, `.ts` and all. */
function loadedByTheHooks(): string[] {
  return readdirSync(HOOKS)
    .filter((name) => name.endsWith(".mjs"))
    .flatMap((name) => [...readFileSync(join(HOOKS, name), "utf8").matchAll(/["'](\.\.\/\.\.\/src\/[^"']+\.ts)["']/g)].map((found) => resolve(HOOKS, found[1] ?? "")));
}

/** Loads each file it is given, in a plain node of its own as a hook is, and says which could not be loaded, and why. */
const LOAD = `
import { pathToFileURL } from "node:url";
const failed = [];
for (const file of process.argv.slice(1)) await import(pathToFileURL(file).href).catch((error) => failed.push(file + ": " + (error.code ?? error.message)));
process.stdout.write(JSON.stringify(failed));
`;

/**
 * The hooks in `.claude/hooks` run in plain node, with nothing to build them.
 * Node strips the types from a file of the source, but does not find files as
 * the compiler does: it follows an import only to a file named whole, `.ts`
 * and all, which the source never names so; and of an import that names only
 * types inside its braces, `import { type A } from "./a"`, it keeps the
 * import of the file, where `import type` goes whole. A hook that cannot load
 * a file says nothing — the way the note after an edit once fell silent
 * unseen — so the claim is tested the way it is meant: plain node loads them.
 */
describe("the agent's harness", () => {
  it("loads from the source only files that plain node can load", () => {
    const loaded = loadedByTheHooks();
    const failed: unknown = JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", LOAD, ...loaded], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));
    expect(loaded.length).toBeGreaterThan(0);
    expect(failed).toEqual([]);
  });
});
