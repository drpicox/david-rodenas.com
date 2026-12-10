import { rmSync, unlinkSync } from "node:fs";
import { join } from "node:path";

/**
 * A folder taken away, with the copy in it — the folder itself, or one inside
 * it — whose node_modules is a link to the checkout's: the link unlinked
 * first, so that removing the rest can never reach into what it links to.
 * Only unlinked: asked to remove a link to a folder, node follows it, and
 * refuses. Tried again a few times, as a test stopped on the way out may
 * still be letting go of a file in it.
 */
export function takenAway(folder, copy = folder) {
  try {
    unlinkSync(join(copy, "node_modules"));
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
