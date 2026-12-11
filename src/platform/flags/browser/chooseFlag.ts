import type { FlagStore } from "../FlagStore";

/**
 * The reader's own choice of a flag, made on a page — the canvas asked for
 * instead of the bench a trial showed — kept, and taken out of the address
 * that asked for the flag, `?lcars=on`, which would ask again at the next
 * load, over the choice. The page keeps its place in the browser's history,
 * under the address it is at, less that.
 */
export function chooseFlag(flags: FlagStore, name: string, on: boolean): void {
  flags.set(name, on);
  const query = new URLSearchParams(window.location.search);
  // A flag with choices is chosen as `search=palette`, and asked for in the address as `?search=palette`.
  const asked = name.replace(/=.*/, "");
  if (!query.has(asked)) return;
  query.delete(asked);
  const search = query.toString();
  window.history.replaceState(window.history.state, "", `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`);
}
