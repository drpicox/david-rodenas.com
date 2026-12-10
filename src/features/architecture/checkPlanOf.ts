/** Where a tree is checked: nowhere, where it stands, or in a copy of it alone. */
export type CheckPlace = "known green" | "in place" | "in a copy";

/**
 * Where the tree a commit or a push would make is checked, on the commit it
 * is made on. One found green on that same commit before is not checked
 * again: the same files to the byte, after the same history, so committing it
 * again, or amending only the message, costs nothing. Found green on another
 * commit only, it is checked again — a revert, an amend that changes the
 * files, a commit taken onto another line — since the history's checks count
 * what changed since the commit it is made on. The working tree is checked
 * where it stands. Any other tree — part of the work staged and the rest not,
 * or a commit being pushed that the folder has moved on from — is checked in a
 * copy of itself, since what the folder holds beside it could break a commit
 * that is right, or mend one that is not, and the deploy builds only what is
 * committed. A working tree that could not be read is never taken for the one
 * being checked.
 */
export function checkPlanOf(made: { readonly on: string; readonly tree: string }, working: string | null, green: { has(on: string, tree: string): boolean }): CheckPlace {
  if (green.has(made.on, made.tree)) return "known green";
  return made.tree === working ? "in place" : "in a copy";
}
