/** Who a note is said to: one agent of one session, as the hook after an edit is told. */
export interface Listener {
  readonly session?: string;
  /** A subagent's own id; none for the session's main agent. */
  readonly agent?: string;
  /** How many times its conversation had been compacted, as far as can be seen. */
  readonly compactions: number;
}

/** What each agent of one session has been told: a key for each note, and how many times its conversation had been compacted then. */
export interface Said {
  readonly session: string;
  readonly agents: Readonly<Record<string, { readonly keys: readonly string[]; readonly compactions: number }>>;
}

/** The name the session's main agent is remembered by: the hook is given an id only for a subagent. */
const MAIN = "main";

/**
 * Whether a note is said, and what is remembered once it is. A note is said
 * to an agent the first time it hears it, and not again while the agent still
 * has it: said on every edit of a file, the same words only crowded out what
 * mattered. Each agent of a session hears it for itself, since a subagent
 * starts with nothing of what its session's other agents were told — though
 * it is given the session's id. An agent whose conversation was compacted
 * since hears it again, since what it was told went with it. Another session
 * hears it afresh, and only its own is remembered. With no session to
 * remember it by, or a memory that cannot be read, it is said.
 */
export function onceToEachAgent(before: Said | undefined, listener: Listener, key: string): { readonly say: boolean; readonly said: Said } {
  const { session, compactions } = listener;
  if (!session) return { say: true, said: { session: "", agents: {} } };
  const agent = listener.agent ?? MAIN;
  const agents = before?.session === session && typeof before.agents === "object" && before.agents !== null ? before.agents : {};
  const heard = agents[agent];
  const keys = heard?.compactions === compactions && Array.isArray(heard.keys) ? heard.keys : [];
  if (keys.includes(key)) return { say: false, said: { session, agents } };
  return { say: true, said: { session, agents: { ...agents, [agent]: { keys: [...keys, key], compactions } } } };
}
