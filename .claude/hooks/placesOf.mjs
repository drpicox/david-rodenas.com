import { join } from "node:path";
import { gitIn } from "./gitIn.mjs";

/**
 * Where the check keeps what it knows. The trees found green and the last
 * red go beside the repository every checkout shares, since a tree is the
 * same tree in whichever it is checked out; the history and the notes, which
 * are of one checkout's work, go in that checkout's own part of `.git`.
 */
export function placesOf(root) {
  const [gitDir, shared, history, notes] = gitIn(root)("rev-parse", "--path-format=absolute", "--git-dir", "--git-common-dir", "--git-path", "claude-history.json", "--git-path", "claude-notes.json").split("\n");
  return { gitDir, history, notes, green: join(shared, "claude-green"), red: join(shared, "claude-red.json") };
}
