/** Where a folder stands in git: the top of its checkout, and the repository every checkout of it shares, both as they really are. */
export interface Checkout {
  readonly top: string;
  readonly repository: string;
}

/**
 * The checkout a hook of Claude Code checks: the one the agent works in, as
 * the cwd the hook is handed says, at its top — so a worktree checks itself,
 * where the project's folder, which Claude Code keeps where the session
 * began, would check the checkout the agent left. A folder of another
 * repository is not the project's to check, so the hook goes back to the
 * project; and with neither in a repository, there is nothing to check.
 */
export function hookRootOf(where: { readonly cwd?: string; readonly projectDir?: string }, checkoutOf: (dir: string) => Checkout | null): string | null {
  const here = where.cwd ? checkoutOf(where.cwd) : null;
  const project = where.projectDir ? checkoutOf(where.projectDir) : null;
  if (here && (!project || here.repository === project.repository)) return here.top;
  return project?.top ?? null;
}
