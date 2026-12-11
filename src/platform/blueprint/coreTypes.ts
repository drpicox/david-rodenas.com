import { flagOf } from "./flagOf";
import { lineSaid } from "./statistics/lineSaid";
import { numberSaid } from "./numberSaid";
import type { PinType } from "./PinType";
import type { StraightLine } from "./StraightLine";
import type { Table } from "./Table";

const SHOWN = 6;

/** A node is handed yes or no, never neither: a value that says neither is no. */
const yes = (value: unknown) => flagOf(value) === true;

function tableSaid(value: unknown): string {
  const { rows, columns } = value as Table;
  const names = columns.slice(0, SHOWN).map((column) => column.name).join(", ");
  const more = columns.length > SHOWN ? ` +${columns.length - SHOWN}` : "";
  return `${rows.length} ${rows.length === 1 ? "row" : "rows"} · ${names}${more}`;
}

/**
 * What flows along the wires of every blueprint, whatever the features
 * bring: a number, some words, yes or no, a table, the straight line a trend
 * fits, to draw over a picture, and the value of a dial, which takes the
 * shape of whatever it is wired into. All but the table and the line are
 * written by hand too, where no wire brings them.
 */
export const coreTypes: readonly PinType[] = [
  { name: "number", label: "a number", colour: "--bp-number", describe: (value) => numberSaid(Number(value)), writable: true },
  { name: "text", label: "some words", colour: "--bp-text", describe: (value) => `“${String(value)}”`, writable: true },
  { name: "flag", label: "yes or no", colour: "--bp-flag", describe: (value) => (yes(value) ? "yes" : "no"), writable: true },
  { name: "table", label: "a table", colour: "--bp-table", describe: tableSaid },
  { name: "line", label: "a straight line", colour: "--bp-line", describe: (value) => lineSaid(value as StraightLine) },
  {
    name: "value",
    label: "a dial's value",
    plain: { label: "a setting's value" },
    colour: "--bp-value",
    describe: (value) => (typeof value === "number" ? numberSaid(value) : typeof value === "boolean" ? (value ? "yes" : "no") : String(value)),
    becomes: { number: (value) => Number(value), text: (value) => String(value), flag: yes },
    writable: true,
  },
];
