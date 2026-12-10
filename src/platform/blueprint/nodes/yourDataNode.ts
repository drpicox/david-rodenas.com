import type { NodeKind } from "../NodeKind";
import type { Cell, Column, Row, Table } from "../Table";

/** The separator a pasted table uses: a tab, as a spreadsheet copies; a semicolon, as one set to a decimal comma saves; or a comma. */
const separatorOf = (line: string) => (line.includes("\t") ? "\t" : line.includes(";") ? ";" : ",");
/** A line's values, parted by the separator its table's first line uses, and by a tab wherever one stands: no one types a tab into a value, and a spreadsheet copies its cells with one. */
const valuesOf = (line: string, separator: string) => line.split(separator).flatMap((value) => value.split("\t")).map((value) => value.trim());
/** A count of things, said: 1 value, 3 values. */
const counted = (count: number, thing: string) => `${count} ${thing}${count === 1 ? "" : "s"}`;

/** The values written on a line, those left empty at its end left out: what a spreadsheet copies of an empty last cell, or a table saved by one ends a line with. */
function written(values: readonly string[]): readonly string[] {
  let end = values.length;
  while (end > 0 && values[end - 1] === "") end -= 1;
  return values.slice(0, end);
}

/** A line as the box shows it, a tab the space it looks like, as far as forty characters. */
function shown(line: string): string {
  const said = line.replace(/\s+/g, " ").trim();
  return said.length > 40 ? `${said.slice(0, 40).trimEnd()}…` : said;
}

/**
 * The values of every line after the first, which names the columns. A
 * line that cannot be a row of the table the first names — fewer values
 * than it names, or more, as where a table pasted into the middle of
 * another meets it, or where a comma is written for a decimal point in a
 * table of commas — is said, by its number as the box shows it, and as it
 * reads: where the paste went wrong, which the picture after it could not
 * say.
 */
function rowsOf(lines: readonly { readonly line: string; readonly number: number }[], separator: string, names: readonly string[]): string[][] {
  return lines.map(({ line, number }) => {
    const values = valuesOf(line, separator);
    const given = written(values).length;
    if (values.length < names.length || given > names.length) throw new Error(`line ${number} does not read: ${shown(line)} (${counted(given, "value")}, where the first line has ${counted(names.length, "name")})`);
    return values;
  });
}

/** A number as a table writes a year: whole, in four figures. */
const aYear = (cell: Cell) => typeof cell === "number" && Number.isInteger(cell) && cell >= 1000 && cell <= 2999;
/** What a column of years is called, in the languages a reader of this site may paste a table in. */
const YEARS = new Set(["year", "years", "yr", "any", "anys", "año", "años", "ano", "anos", "année", "années", "annee", "annees", "jahr", "jahre", "anno", "anni"]);

/**
 * The column that says which row a row is, as the site's own years do: one
 * called the year, whose every value is a whole year; failing that, the
 * first, down the side of the table, if its every value is one. Never
 * another column only because its numbers look like years: a height of 1200
 * metres, a rainfall of 1500 millimetres, a count of visitors, which is what
 * was measured.
 */
function yearsAt(names: readonly string[], rows: readonly Row[]): number {
  const years = (name: string) => rows.length > 0 && rows.every((row) => aYear(row[name] ?? null));
  const called = names.findIndex((name) => YEARS.has(name.toLowerCase()) && years(name));
  return called >= 0 ? called : names[0] !== undefined && years(names[0]) ? 0 : -1;
}

/**
 * A table pasted as text — its first line the names of its columns, then a
 * line a row — so a reader's own numbers can be set beside the site's. A
 * column is of numbers when every cell in it that holds anything is one. Its
 * years, called so in a reader's own language or standing first, say which
 * row a row is, as the site's own years do — what a picture runs along, what
 * a filter keeps some of, what a join matches — and what was measured is the
 * rest. It is pasted over the table it holds, which is there to be replaced;
 * a line that cannot be a row of the table is named.
 */
export const yourDataNode: NodeKind = {
  name: "your-data",
  title: "Your numbers",
  role: "source",
  shelf: "Tables",
  summary: "A table you paste as text, a first line of names, then a line a row: your own numbers, beside the site's.",
  words: ["paste", "import", "csv", "spreadsheet", "data"],
  inputs: [{ name: "text", label: "", type: "text", initial: "year, value\n2024, 1\n2025, 2", editor: { kind: "text", lines: 5, pasted: true } }],
  outputs: [{ name: "table", label: "table", type: "table" }],
  run: (inputs) => {
    const lines = String(inputs["text"] ?? "")
      .split(/\r?\n/)
      .map((line, at) => ({ line, number: at + 1 }))
      .filter(({ line }) => line.trim() !== "");
    const [head, ...body] = lines;
    const separator = separatorOf(head?.line ?? "");
    const decimalComma = separator !== ",";
    const names = written(valuesOf(head?.line ?? "", separator)).map((name, at) => name || `column${at + 1}`);
    if (names.length === 0) throw new Error("paste a table: a first line of names, then a line a row");
    const cells = rowsOf(body, separator, names);
    const asNumber = (text: string) => Number(decimalComma ? text.replace(",", ".") : text);
    const numeric = names.map((_, at) => cells.every((row) => (row[at] ?? "") === "" || Number.isFinite(asNumber(row[at] ?? ""))));
    const rows = cells.map((row) => Object.fromEntries(names.map((name, at): [string, Cell] => [name, (row[at] ?? "") === "" ? null : numeric[at] ? asNumber(row[at] ?? "") : (row[at] ?? "")])));
    const years = yearsAt(names, rows);
    const columns: Column[] = names.map((name, at) => ({ name, kind: numeric[at] ? "number" : "text", ...(at === years && { key: true }) }));
    return { outputs: { table: { columns, rows, credits: [{ said: "Your own numbers." }] } satisfies Table } };
  },
};
