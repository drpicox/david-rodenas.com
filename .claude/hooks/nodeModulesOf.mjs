import { existsSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * The node_modules the checkout's tools come from: its own, or, for a
 * worktree inside the project that has none, the first above it, as node
 * itself would find it. A copy the checks or the tools run in links this
 * one in, so both find the same.
 */
export function nodeModulesOf(root) {
  for (let dir = root; dirname(dir) !== dir; dir = dirname(dir)) if (existsSync(join(dir, "node_modules", ".bin"))) return realpathSync(join(dir, "node_modules"));
  return join(root, "node_modules");
}
