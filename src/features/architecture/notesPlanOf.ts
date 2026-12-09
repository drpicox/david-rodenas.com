/** What is known, when a file is edited, of the notes the check writes beside the history: times, in milliseconds. */
export interface NotesTimes {
  /** When they were last written; none, if they never were. */
  readonly writtenAt?: number;
  /** When HEAD last moved — a commit, a checkout, a pull — after which the history they were read from is short of something. */
  readonly headMovedAt: number;
  /** When they were last set to be written again; none, if never. */
  readonly refreshStartedAt?: number;
  readonly now: number;
}

/** Long enough for the history to be read with time to spare: a rewriting that has not ended by then is taken to have failed. */
const PATIENCE = 60_000;

/**
 * Whether the notes are read, and whether they are set to be written again.
 * Notes written since HEAD last moved are read as they are, though the files
 * have changed since: what a file changes with, and what needs it, move
 * slowly, and the check writes them again whenever it runs. Notes older than
 * HEAD are not read, since the history they come from is short of a commit at
 * least, and are written again, once: not again while the rewriting begun
 * since may still be under way.
 */
export function notesPlanOf(times: NotesTimes): { readonly read: boolean; readonly refresh: boolean } {
  const fresh = times.writtenAt !== undefined && times.writtenAt >= times.headMovedAt;
  const underway = times.refreshStartedAt !== undefined && times.refreshStartedAt >= times.headMovedAt && times.now - times.refreshStartedAt < PATIENCE;
  return { read: fresh, refresh: !fresh && !underway };
}
