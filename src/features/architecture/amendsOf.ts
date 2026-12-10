/** `--amend`, whole or shortened as git takes it — `--am` is no other option of a commit's — and what takes it back. */
const AMEND = /^--am(?:e(?:nd?)?)?$/;
const NO_AMEND = /^--no-am(?:e(?:nd?)?)?$/;

/**
 * Whether a commit amends the last one, which it then replaces: git does not
 * tell its hook before a commit, so the hook reads git's command line, as
 * `ps` shows the git that runs it — the git an alias starts has the alias
 * spelled out. The last of `--amend` and `--no-amend` says, and only before
 * `--`, after which every word is a path. `ps` shows the words without their
 * quotes, so a message given with `-m` that holds `--amend` as a word of its
 * own reads as one; a message given with `-F` is in a file.
 */
export function amendsOf(commandLine: string): boolean {
  let amends = false;
  for (const word of commandLine.split(/\s+/)) {
    if (word === "--") break;
    if (AMEND.test(word)) amends = true;
    else if (NO_AMEND.test(word)) amends = false;
  }
  return amends;
}
