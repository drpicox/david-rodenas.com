/**
 * The line Claude Code writes into a transcript when it compacts the
 * conversation, as it stands on a line of its own. Written inside a string —
 * the output of a tool that read a transcript — its quotes would be escaped,
 * so a quoted one is never counted.
 */
const COMPACTED = '"subtype":"compact_boundary"';

/**
 * How many times a conversation has been compacted, as its transcript tells:
 * each time, what the agent was told before is summed up and the words are
 * gone. None, for a conversation never compacted, or no transcript.
 */
export function compactionsIn(transcript: string): number {
  let count = 0;
  for (let at = transcript.indexOf(COMPACTED); at >= 0; at = transcript.indexOf(COMPACTED, at + COMPACTED.length)) count += 1;
  return count;
}
