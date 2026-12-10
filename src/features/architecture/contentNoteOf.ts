/** What a hook asks of the disk: where a path really is, through any link, and whether a file is there. */
export interface Disk {
  real(path: string): string;
  exists(path: string): boolean;
}

/** The map of where the site's material comes from, and of what must never be claimed: personal, so never committed. */
const SOURCES = "SOURCES.local.md";

/**
 * Where the sources are for a checkout: at its top, or, since they are never
 * committed and so never in a worktree, at the top of the checkout that holds
 * the repository every checkout shares; none, when neither has them.
 */
function sourcesOf(root: string, repository: string, disk: Disk): string | null {
  const holder = repository.replace(/\/+$/, "").replace(/\/\.git$/, "");
  return [`${root}/${SOURCES}`, `${holder}/${SOURCES}`].find((path) => disk.exists(path)) ?? null;
}

/**
 * What an agent is told the first time it edits a page of the site: the one
 * rule that outranks the others, that nothing goes on a page that is not
 * verified in SOURCES.local.md, said where that file is, at the moment it
 * matters; and that a reviewer reads the change before it is committed. A
 * subagent cannot start the reviewer, since Claude Code gives a subagent no
 * tool to start another: it is told to check the change itself as the
 * reviewer would, to push nothing the reviewer must read before it has, and
 * to say what it changed, so that the agent that started it asks. Or, for a
 * file outside content/, nothing. Both the checkout and the file are first
 * taken to where they really are, so a page edited through a link is the
 * same page.
 */
export function contentNoteOf(edit: { readonly root: string; readonly repository: string; readonly file: string; readonly subagent?: boolean }, disk: Disk): string | null {
  if (!edit.file) return null;
  const root = disk.real(edit.root).replace(/\/+$/, "");
  const file = disk.real(edit.file);
  if (!file.startsWith(`${root}/content/`)) return null;
  const page = file.slice(root.length + 1);
  const sources = sourcesOf(root, disk.real(edit.repository), disk);
  const read = sources
    ? `read it first, at ${sources} — its rule, and what must never be claimed — and, where a figure cannot be traced, write the weaker sentence.`
    : `${SOURCES} is not committed, and is neither in this checkout nor in the one that holds the repository: no new figure or claim can be verified until it is at hand, so write none.`;
  const reviewed = edit.subagent
    ? "You are a subagent, and cannot start another: the agent that started you asks the claims reviewer. Check the change yourself as .claude/agents/claims-reviewer.md does; push no new figure, and no claim but of how the site itself works, before the reviewer has read it; and say in your report what you changed under content/."
    : `Before committing, ask the claims reviewer (the claims-reviewer agent) to check what changed under content/, handing it the diff and where ${SOURCES} is.`;
  return [`${page} is a page of the site, and nothing goes on one that is not verified in ${SOURCES}: ${read}`, reviewed, "Nothing career-facing goes out without David's yes."].join(" ");
}
