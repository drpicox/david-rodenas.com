/** Where a tree is checked: nowhere, where it stands, or in a copy of it alone. */
export type CheckPlace = "known green" | "in place" | "in a copy";

/**
 * Where the tree a commit or a push would make is checked. A tree found green
 * before is not checked again: it holds the same files to the byte, so
 * committing it again, amending only the message, or going back to it costs
 * nothing. The working tree is checked where it stands. Any other tree — part
 * of the work staged and the rest not, or a commit being pushed that the
 * folder has moved on from — is checked in a copy of itself, since what the
 * folder holds beside it could break a commit that is right, or mend one that
 * is not, and the deploy builds only what is committed. A working tree that
 * could not be read is never taken for the one being checked.
 */
export function checkPlanOf(tree: string, working: string | null, green: { has(tree: string): boolean }): CheckPlace {
  if (green.has(tree)) return "known green";
  return tree === working ? "in place" : "in a copy";
}
