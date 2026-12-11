import type { Done } from "../../../platform/blueprint/Evaluation";
import { literalAs } from "../../../platform/blueprint/run/literalAs";
import type { Literal, NodeKind, RunContext } from "../../../platform/blueprint/NodeKind";
import { resultOf } from "../said/resultOf";

/** A list's previews are drawn as it opens: past this, the choices not reached say nothing rather than keep a reader waiting. */
const BUDGET = 40;

/** What a step is handed to run on alone: nothing from a file, which a preview never fetches. */
const UNFETCHED: RunContext = {
  read: (path) => {
    throw new Error(`${path} is not fetched to say what a choice would give`);
  },
};

/**
 * What one step would give for each choice of a list, said before it is
 * chosen — 2015: keeps 11 of 19 years — so that a reader sees what a choice
 * does before making it. Only that step runs, on what it is handed and has
 * written (as a run hands it, each input not handed starting where it
 * starts), the choice written on the input it is for as a hand writes it.
 * It never fetches a file, which would keep the list waiting for what may
 * never be chosen: a step that needs one says nothing of that choice, nor
 * does one the choice makes fail. Within a time budget: the choices it does
 * not reach in time say nothing either.
 */
export function choicePreview(kind: NodeKind, handed: Readonly<Record<string, unknown>>, pin: string, choices: readonly Literal[], budget = BUDGET, now: () => number = () => performance.now()): ReadonlyMap<Literal, string> {
  const start = now();
  const type = kind.inputs.find((input) => input.name === pin)?.type ?? "value";
  const starts = Object.fromEntries(kind.inputs.flatMap((input) => (input.initial === undefined ? [] : [[input.name, literalAs(input.type, input.initial)]])));
  const said = new Map<Literal, string>();
  for (const choice of choices) {
    if (now() - start > budget) break;
    const inputs = { ...starts, ...handed, [pin]: literalAs(type, choice) };
    try {
      const ran = kind.run(inputs, UNFETCHED);
      const done: Done = { state: "done", inputs, outputs: ran.outputs ?? {}, settled: ran.settled ?? {}, said: ran.said ?? "", key: [] };
      said.set(choice, resultOf(kind, done, { brief: true }));
    } catch {
      // A choice the step cannot run on, or one it would fetch a file for, says nothing.
    }
  }
  return said;
}
