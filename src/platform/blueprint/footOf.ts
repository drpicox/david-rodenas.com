import type { NodeResult } from "./Evaluation";

/** Some names said as a person says them: one, two and three. */
const and = (names: readonly string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? ""));

/**
 * The line at a node's foot: what came out, or why nothing did, in words. A
 * node held back names the node that holds it back, by the title it is
 * given — the one a reader knows it by, where the text calls it by a name
 * no reader sees — waiting for it while it fetches a file, held back by it
 * where it cannot run. What a node lacks is said as what a reader does
 * about it.
 */
export function footOf(result: NodeResult | undefined, kind: string, holder?: string): { readonly said: string; readonly trouble: boolean } {
  if (!result) return { said: "", trouble: false };
  if (result.state === "done") return { said: result.said, trouble: false };
  if (result.state === "failed") return { said: result.message, trouble: true };
  if (result.state === "waiting") return { said: "fetching its data…", trouble: false };
  if (result.state === "blocked") return { said: `${result.fetching === undefined ? "held back by" : "waits for"} ${holder ?? result.by}`, trouble: false };
  if (result.state === "missing") return { said: `choose where it reads its ${and(result.pins)} from`, trouble: true };
  return { said: `there is no kind of node called ${kind}`, trouble: true };
}
