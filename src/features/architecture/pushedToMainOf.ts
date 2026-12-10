/** A line in which git says it moved main: `   27adc52..384e269  HEAD -> main`, or with three dots and a `+` when forced over it. */
const MOVED = /^\s*\+?\s*[0-9a-f]{7,40}\.{2,3}([0-9a-f]{7,40})\s+\S+\s+->\s+(?:refs\/heads\/)?main(?:\s|$)/m;
/** A push only tried, which says the same lines and sends nothing. */
const TRIED = /\bgit\b[^;&|\n]*\bpush\b[^;&|\n]*\s(?:--dry-run|-n)(?=\s|$)/;

/**
 * The commit a push sent to main, as git says it once the push is made, in
 * whatever else the command said, or nothing when it sent none there: the
 * push refused, nothing new to send, another branch, a fetch, which says
 * `-> origin/main`, or a push only tried.
 */
export function pushedToMainOf(command: string, said: string): string | null {
  if (TRIED.test(command)) return null;
  return MOVED.exec(said)?.[1] ?? null;
}
