/** The deploy of a commit, as GitHub has it: how far it has come, how it ended once it has, and where to see it. */
export interface DeployRun {
  readonly status: string;
  readonly conclusion: string | null;
  readonly url: string;
}

/**
 * The deploy of a commit, from what GitHub says of its checks: the check of
 * the job that deploys — the latest of them, when it ran again — or nothing,
 * while GitHub has none yet, the run of a push being made a moment after it,
 * and when what it says is something else.
 */
export function deployRunOf(checks: unknown, job: string): DeployRun | null {
  const runs = (checks as { check_runs?: unknown } | null)?.check_runs;
  if (!Array.isArray(runs)) return null;
  const latest = runs
    .filter((run): run is Record<string, unknown> => typeof run === "object" && run !== null && run.name === job && typeof run.status === "string")
    .sort((a, b) => Number(b.id) - Number(a.id))[0];
  if (!latest) return null;
  return { status: latest.status as string, conclusion: typeof latest.conclusion === "string" ? latest.conclusion : null, url: typeof latest.html_url === "string" ? latest.html_url : "" };
}
