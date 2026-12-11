import type { Done } from "../../platform/blueprint/Evaluation";
import type { NodeKind } from "../../platform/blueprint/NodeKind";
import { rowsLeftOut } from "../../platform/blueprint/rowsLeftOut";
import type { Table } from "../../platform/blueprint/Table";
import { type Called, rowsCalled } from "./rowsCalled";

/** What a list of steps knows of a step besides what it gave. */
export interface StepFacts {
  /** Its own title, as a picture's card on the board is titled. */
  readonly title?: string;
  /** The titles of the pictures that show what it works out, as `stepsOf` says them with it. */
  readonly shown?: readonly string[];
  /** Only what it gave, as a choice in a list says it beside the others. */
  readonly brief?: boolean;
}

/** Some names said as a person says them: one, two and three. */
const and = (names: readonly string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? ""));

const counted = (count: number, called: Called) => `${count} ${count === 1 ? called.one : called.many}`;

/** The years a table holds, first to last, where a key says which year a row is. */
function yearsOf(table: Table): string | undefined {
  if (!table.columns.some((column) => column.key && column.name === "year")) return undefined;
  const years = table.rows.map((row) => row["year"]).filter((year): year is number => typeof year === "number");
  if (years.length === 0) return undefined;
  const [first, last] = [Math.min(...years), Math.max(...years)];
  return first === last ? `in ${first}` : `${first} to ${last}`;
}

/** What a step's table holds, said in its grain, against the table it was handed where it gave back some of those very rows. */
function tableSaid(gave: Table, handed: Table | undefined, brief: boolean): string {
  const left = handed && rowsLeftOut(handed, gave);
  const years = brief ? undefined : yearsOf(gave);
  if (handed === undefined || left === undefined) return [counted(gave.rows.length, rowsCalled(gave)), years].filter(Boolean).join(", ");
  if (left.count === 0) return [`all ${counted(gave.rows.length, rowsCalled(gave))}`, years].filter(Boolean).join(", ");
  const kept = `keeps ${gave.rows.length === 0 ? "none" : gave.rows.length} of ${counted(handed.rows.length, rowsCalled(handed))}`;
  if (brief) return kept;
  return [kept, left.named ? `leaving out ${and(left.named)}` : years].filter(Boolean).join(", ");
}

/**
 * The words under a step, in a list of steps: what it gave. A table in its
 * own grain, read off its keys — 19 years, 240 months — with the years it
 * holds; of a step that gave back some of the rows it was handed, how many
 * it kept of how many, and which it left out, where three or fewer, else
 * the years it kept; a figure, or a picture, as the step says it, with its
 * sign. Then where the board shows it: the picture's own title, and those of
 * the pictures that only show what it works out, which `stepsOf` says with
 * it. A choice in a list says only what it gave, beside the others.
 */
export function resultOf(kind: NodeKind, done: Done, facts: StepFacts = {}): string {
  const first = kind.outputs[0];
  const gave = first?.type === "table" ? (done.outputs[first.name] as Table | undefined) : undefined;
  const takes = kind.inputs.find((pin) => pin.type === "table");
  const handed = takes && (done.inputs[takes.name] as Table | undefined);
  const said = gave === undefined ? done.said : tableSaid(gave, handed, facts.brief === true);
  const titles = [...(kind.role === "paint" && facts.title !== undefined ? [facts.title] : []), ...(facts.shown ?? [])];
  return facts.brief || titles.length === 0 ? said : [said, `shown as ${and(titles)}`].filter(Boolean).join(", ");
}
