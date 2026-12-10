/** A program listening on a port: its process, the command it was started with, and the folder it runs in, where that could be told. */
export interface PortHolder {
  readonly pid: number;
  readonly command: string;
  readonly cwd?: string;
}

/** The checkout a folder is in: the innermost that holds it, since a worktree may stand inside the project's own folder. */
function checkoutHolding(folder: string | undefined, checkouts: readonly string[]): string | undefined {
  if (folder === undefined) return undefined;
  return checkouts.filter((checkout) => folder === checkout || folder.startsWith(`${checkout}/`)).sort((a, b) => b.length - a.length)[0];
}

/**
 * Who holds the port the dev server is kept on, said when a session starts:
 * this repository's dev server, running in this checkout or in another of the
 * repository's, whose files it serves and not these; another program, with
 * the command it was started with, which is not this repository's to stop —
 * another project's dev server once sat on the port this one used; or nobody.
 */
export function portHolderSaid(port: number, holder: PortHolder | null, root: string, checkouts: readonly string[]): string {
  if (!holder) return `Port ${port} is free.`;
  const checkout = checkoutHolding(holder.cwd, [root, ...checkouts]);
  if (checkout === root) return `Port ${port} is held by this repository's dev server (pid ${holder.pid}): use it, and leave it running.`;
  if (checkout) return `Port ${port} is held by this repository's dev server, running in another checkout of it (${checkout}) as pid ${holder.pid}: it serves that checkout's files, not this one's; leave it running.`;
  return `Port ${port} is held by another program, not this repository's (pid ${holder.pid}: ${holder.command.slice(0, 160)}): leave it be.`;
}
