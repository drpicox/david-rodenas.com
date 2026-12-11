import type { Done } from "../../../platform/blueprint/Evaluation";
import type { NodeKind } from "../../../platform/blueprint/NodeKind";
import { numberSaid } from "../../../platform/blueprint/numberSaid";
import { rowsLeftOut } from "../../../platform/blueprint/tables/rowsLeftOut";
import type { Table } from "../../../platform/blueprint/Table";
import { type Called, rowsCalled } from "./rowsCalled";

/** A number on the board that shows a figure of a step, as a list of steps says it with that step. */
export interface ShownFacts {
  /** Its title, as its card on the board is titled. */
  readonly title: string;
  /** Which of the step's figures it shows: the output it is wired from, as `stepsOf` says. */
  readonly from: string;
  /** The figure as its card says it — 18 nights, +5.65 days a decade, more each decade — where it has said it. */
  readonly said?: string;
}

/** What a list of steps knows of a step besides what it gave. */
export interface StepFacts {
  /** Its own title, as a picture's card on the board is titled. */
  readonly title?: string;
  /** The numbers that show what it works out, as `stepsOf` says them with it. */
  readonly shown?: readonly ShownFacts[];
  /** Only what it gave, as a choice in a list says it beside the others. */
  readonly brief?: boolean;
}

/** Some names said as a person says them: one, two and three. */
const and = (names: readonly string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? ""));

const counted = (count: number, called: Called) => `${count} ${count === 1 ? called.one : called.many}`;

/** The years a table holds, first to last, where a key says which year a row is, called year however a reader wrote it. */
function yearsOf(table: Table): string | undefined {
  const key = table.columns.find((column) => column.key && column.name.toLowerCase() === "year");
  if (key === undefined) return undefined;
  const years = table.rows.map((row) => row[key.name]).filter((year): year is number => typeof year === "number");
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

/** What a step gave, as its card would say it: a picture what it paints; a step's table in its grain; anything else as the step says it. */
function gaveSaid(kind: NodeKind, done: Done, brief: boolean): string {
  if (kind.role === "paint") return done.painting?.caption ?? done.said;
  const first = kind.outputs[0];
  const gave = first?.type === "table" ? (done.outputs[first.name] as Table | undefined) : undefined;
  const takes = kind.inputs.find((pin) => pin.type === "table");
  return gave === undefined ? done.said : tableSaid(gave, takes && (done.inputs[takes.name] as Table | undefined), brief);
}

/** A figure of a step that its own words do not say, as the number that shows it says it, after its name: highest 18 nights. */
function figureSaid(kind: NodeKind, done: Done, shown: ShownFacts): string {
  const value = done.outputs[shown.from];
  const figure = shown.said ?? (typeof value === "number" ? numberSaid(value) : undefined);
  return [kind.outputs.find((pin) => pin.name === shown.from)?.label ?? shown.from, figure].filter(Boolean).join(" ");
}

/**
 * The words under a step, in a list of steps: what it gave. A table in its
 * own grain, read off its keys — 19 years, 240 months — with the years it
 * holds; of a step that gave back some of the rows it was handed, how many
 * it kept of how many, and which it left out, where three or fewer, else
 * the years it kept; a figure as the step says it, with its sign; a
 * picture as its card says what it paints. Then where the board shows it:
 * the picture's own title, and those of the numbers that show the figure
 * its words say, the first it gives, as a run says a step's first where
 * the step says nothing itself; and every other figure a number shows,
 * each by its name and as that number says it, beside its title, so that
 * no card is said to show a figure it does not. A choice in a list says
 * only what it gave, beside the others.
 */
export function resultOf(kind: NodeKind, done: Done, facts: StepFacts = {}): string {
  const said = gaveSaid(kind, done, facts.brief === true);
  if (facts.brief) return said;
  // A picture's words say what it paints, not any figure it gives besides.
  const says = kind.role === "paint" ? undefined : kind.outputs[0]?.name;
  const shown = facts.shown ?? [];
  const titles = [...(kind.role === "paint" && facts.title !== undefined ? [facts.title] : []), ...shown.filter((one) => one.from === says).map((one) => one.title)];
  const head = titles.length === 0 ? said : [said, `shown as ${and(titles)}`].filter(Boolean).join(", ");
  const others = shown.filter((one) => one.from !== says).map((one) => `${figureSaid(kind, done, one)}, shown as ${one.title}`);
  return [head, ...others].filter(Boolean).join("; ");
}
