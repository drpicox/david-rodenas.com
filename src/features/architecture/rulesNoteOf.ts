/** The DOM, by where a file stands: the page's first script runs in the browser by definition, as the architecture test has it. */
function domRule(path: string): string {
  if (/(^|\/)browser\//.test(path)) return "being under browser/, it may touch the DOM";
  if (path === "main.ts") return "being the page's first script, it may touch the DOM";
  return "the DOM only inside a folder named browser/";
}

/** What a file may import, by its box: a feature's own folder, or the frame. The composition knows every feature, so it is held to neither. */
function importRule(path: string): string {
  if (/^features\/[^/]+\//.test(path)) return "no import from another feature: the composition hands one what another offers";
  if (path.startsWith("platform/")) return "no import from src/features: the frame never needs a feature";
  return "";
}

/** Why the history cannot speak of a file: it is new to it; the notes are being written again after a commit; or writing them failed, and why. */
export type Unspoken = "new" | "stale" | { readonly failed: string };

function openingOf(path: string, why: Unspoken): string {
  if (why === "new") return `${path} is new to the history;`;
  if (why === "stale") return `What the history knows of ${path} is being brought up to date in the background; meanwhile,`;
  return `What the history knows of ${path} could not be brought up to date in the background — tools/architecture-history.mjs said "${why.failed}" — and is being tried again; meanwhile,`;
}

/**
 * What an agent is told of a file the history cannot speak of yet — a file
 * new to it, or any file while the notes on it are brought up to date after a
 * commit: the rules every file keeps, as `architecture.test.ts` holds them at
 * the commit, said at the edit instead, where keeping them costs nothing. A
 * file may export no value at all, as the composition and a file of types do;
 * and the test counts the values, but does not read their names, which only
 * CLAUDE.md asks for. When no test imports the file yet, it is told what that
 * does to the ratchet: a file with something to run that no test imports is
 * one more it counts.
 */
export function rulesNoteOf(path: string, tested: boolean, why: Unspoken): string {
  const name = (path.split("/").pop() ?? path).replace(/\.ts$/, "");
  const rules = ["at most one value export", domRule(path), importRule(path)].filter(Boolean).join("; ");
  const untested = tested ? "" : " No test imports it yet: if it has anything to run, the ratchet's untested count rises unless one does.";
  return `${openingOf(path, why)} like every file, it keeps what architecture.test.ts holds at the commit: ${rules}; and, as CLAUDE.md asks, the value it exports, if any, is named after it (${name}).${untested}`;
}
