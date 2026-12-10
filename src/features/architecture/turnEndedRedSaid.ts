/**
 * The first two lines of what was red: what failed, and the first thing it
 * said. As `workingTreeSaid` has it, and not shared with it: the hooks load
 * this file in plain node, which follows an import only to a file named with
 * its `.ts`, as the source never names one, so a file the hooks load imports
 * no value of the source.
 */
const gistOf = (red: string) =>
  red
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(" ");

/**
 * What the person is told when the hook at the end of a turn lets a red turn
 * end, which it does only so that holding it can never loop: that it ended
 * red, and what was red, when the same red was held twice already; or, when
 * the turn of the prompt was held three times, that what it leaves now was
 * not checked, since no check would have changed whether it ends.
 */
export function turnEndedRedSaid(because: "the same red held twice" | "the prompt held three times", red: string | undefined): string {
  if (because === "the prompt held three times") return "The turn ended, and what it leaves uncommitted was not checked: the turn of this prompt was held three times, the most it is held, so what it leaves may be red.";
  return `The turn ended with what it leaves uncommitted red: the same red was held twice, the most it is held.${red ? ` ${gistOf(red)}` : ""}`;
}
