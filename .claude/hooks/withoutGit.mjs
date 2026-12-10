/**
 * The environment without git's own variables. Git hands a hook the index it
 * is committing, and in a worktree the repository, and every git started
 * under them would act on those: a test's own scratch repository would be
 * written into the commit being made.
 */
export function withoutGit(env = process.env) {
  return Object.fromEntries(Object.entries(env).filter(([name]) => !name.startsWith("GIT_")));
}
