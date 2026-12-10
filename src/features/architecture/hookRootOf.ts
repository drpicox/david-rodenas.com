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
 * After an edit, it is the checkout that holds the file, when that is one of
 * the project's: a subagent is kept in the session's folder, and works in a
 * worktree by the paths of its files.
 */
export function hookRootOf(where: { readonly editing?: string; readonly cwd?: string; readonly projectDir?: string }, checkoutOf: (dir: string) => Checkout | null): string | null {
  const here = where.cwd ? checkoutOf(where.cwd) : null;
  const project = where.projectDir ? checkoutOf(where.projectDir) : null;
  const ours = here && (!project || here.repository === project.repository) ? here : project;
  const holding = where.editing ? checkoutOf(where.editing) : null;
  if (holding && holding.repository === ours?.repository) return holding.top;
  return ours?.top ?? null;
}
