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

/**
 * What an agent is told of a file the history cannot speak of yet — a file
 * new to it, or any file while the notes on it are brought up to date after a
 * commit: the rules every file keeps, as `architecture.test.ts` holds them at
 * the commit, said at the edit instead, where keeping them costs nothing. And,
 * when no test imports the file yet, what that does to the ratchet: a file
 * with something to run that no test imports is one more it counts.
 */
export function rulesNoteOf(path: string, tested: boolean, why: "new" | "stale"): string {
  const name = (path.split("/").pop() ?? path).replace(/\.ts$/, "");
  const rules = [`one value export, named after the file (${name})`, domRule(path), importRule(path)].filter(Boolean).join("; ");
  const opening = why === "new" ? `${path} is new to the history;` : `What the history knows of ${path} is being brought up to date in the background; meanwhile,`;
  const untested = tested ? "" : " No test imports it yet: if it has anything to run, the ratchet's untested count rises unless one does.";
  return `${opening} like every file, it keeps what architecture.test.ts holds at the commit: ${rules}.${untested}`;
}
