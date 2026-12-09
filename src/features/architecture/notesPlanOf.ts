/** What is known, when a file is edited, of the notes the check writes beside the history: times, in milliseconds. */
export interface NotesTimes {
  /** When they were last written; none, if they never were. */
  readonly writtenAt?: number;
  /** When HEAD last moved — a commit, a checkout, a pull — after which the history they were read from is short of something. */
  readonly headMovedAt: number;
  /** When they were last set to be written again; none, if never. */
  readonly refreshStartedAt?: number;
  /** When writing them again last ended in failure; none, if it never did, or did well since. */
  readonly refreshFailedAt?: number;
  readonly now: number;
}

/** Long enough for the history to be read with time to spare: a rewriting that has not ended by then is taken to have failed. */
const PATIENCE = 60_000;

/**
 * Whether the notes are read, whether they are set to be written again, and
 * whether the last try to write them failed. Notes written since HEAD last
 * moved are read as they are, though the files have changed since: what a
 * file changes with, and what needs it, move slowly, and the check writes
 * them again whenever it runs. Notes older than HEAD are not read, since the
 * history they come from is short of a commit at least — and of notes written
 * in the very moment it moved, a coarse clock cannot tell which came first —
 * and are written again, once: not again while the rewriting begun since may
 * still be under way. A rewriting that failed is said, and tried again at the
 * next edit, which may have mended what it failed on.
 */
export function notesPlanOf(times: NotesTimes): { readonly read: boolean; readonly refresh: boolean; readonly failed: boolean } {
  const { writtenAt, headMovedAt, refreshStartedAt, refreshFailedAt, now } = times;
  const fresh = writtenAt !== undefined && writtenAt > headMovedAt;
  const begun = refreshStartedAt !== undefined && refreshStartedAt > headMovedAt;
  const failed = !fresh && begun && refreshFailedAt !== undefined && refreshFailedAt >= refreshStartedAt;
  const underway = begun && !failed && now - refreshStartedAt < PATIENCE;
  return { read: fresh, refresh: !fresh && !underway, failed };
}
