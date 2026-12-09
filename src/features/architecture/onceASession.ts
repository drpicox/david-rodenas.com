/** What has been said to the agent in one of its sessions: a key for each note. */
export interface Said {
  readonly session: string;
  readonly keys: readonly string[];
}

/**
 * Whether a note is said, and what is remembered once it is: a note is said
 * the first time in a session and not again in it, since the agent still has
 * it — said on every edit of a file, the same words only crowded out what
 * mattered. Another session hears it afresh, and remembers only its own. With
 * no session to remember it by, or a memory that cannot be read, it is said.
 */
export function onceASession(before: Said | undefined, session: string | undefined, key: string): { readonly say: boolean; readonly said: Said } {
  if (!session) return { say: true, said: { session: "", keys: [] } };
  const keys = before?.session === session && Array.isArray(before.keys) ? before.keys : [];
  return keys.includes(key) ? { say: false, said: { session, keys } } : { say: true, said: { session, keys: [...keys, key] } };
}
