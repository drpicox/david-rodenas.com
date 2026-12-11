/** One small change made on a line of a file, and how the tests that import the file ended with it made. */
export interface MutationRun {
  readonly file: string;
  readonly line: number;
  readonly from: string;
  readonly to: string;
  /** How the tests ended: their exit status, or none where they were stopped. */
  readonly status: number | null;
  /** Whether they ran on past the time a run may take, and were stopped: no pass, and no status either. */
  readonly hung: boolean;
  /** What they said. */
  readonly output: string;
}

/** A piece of code, in markdown, with the bar a table's cells are split by written so that it splits nothing. */
const code = (text: string) => `\`${text.replaceAll("|", "\\|")}\``;
/** Things named one after another, the last after an and. */
const listed = (items: readonly string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
/** The tests that import a file, asked to run, find none: vitest says so and passes. */
const noneImport = (run: MutationRun) => /No test files found/.test(run.output);
/** A change is caught where the tests did not pass with it made — they failed, or ran on until they were stopped, which leaves them no status — and never where no test imports its file. */
const caught = (run: MutationRun) => run.status !== 0 && !noneImport(run);

/** How the changes to be made were shared out among the files the lines offered them in, where fewer were to be made than offered: `into` so many of the `files`. */
function sharedOut(into: number, files: number): string {
  if (files < 2) return "";
  if (into === files) return ", shared out among them";
  return `, in ${into === 1 ? "one" : into} of them`;
}

/**
 * What a run of the mutation tool says, in markdown, for the summary of the
 * deploy's run or for whoever ran it: the lines it broke, and the files they
 * were asked for in; why they are the last commit's, where the commit asked
 * for is not in this clone; the names that named no file whose lines changed;
 * how many small changes those lines offered and how the ones to be made
 * were shared out, where fewer were to be made; how many of those were left
 * unmade for want of time; how many a test caught, and a row for each it
 * did not, the same change on the same line counted rather than listed
 * again. A change whose tests ran on until they were stopped is
 * caught, since they did not pass; one in a file no test imports is not,
 * and is said so.
 */
export function mutationReportOf(report: {
  readonly asked: { readonly range: string; readonly notInClone?: string; readonly only: readonly string[] };
  readonly plan: { readonly tried: readonly { readonly changes: readonly unknown[] }[]; readonly offered: { readonly changes: number; readonly files: number }; readonly unnamed: readonly string[] };
  readonly runs: readonly MutationRun[];
  /** How long, in milliseconds, the tests may run with a change made before they are stopped. */
  readonly hang: number;
}): string {
  const { asked, plan, runs } = report;
  const named = asked.only.length > 0 ? ` in ${listed(asked.only.map(code))}` : "";
  const said = [`### Broken on purpose: the lines ${asked.range === "HEAD" ? "not committed yet" : asked.range} changed${named}`];
  const ended = () => `${said.join("\n\n")}\n`;
  if (asked.notInClone) said.push(`The commit the lines were to be counted from, ${code(asked.notInClone.slice(0, 7))}, is not in this clone, as one a push wrote over is not: these are the last commit's lines.`);
  // Where every name named nothing, no line was looked at, and to say there was nothing on them to break would say one was.
  const noneNamed = asked.only.length > 0 && plan.unnamed.length === asked.only.length;
  if (plan.unnamed.length > 0) said.push(`${listed(plan.unnamed.map(code))} named no file of the source whose lines changed, tests aside${noneNamed ? ", so nothing was broken" : ""}.`);
  if (noneNamed) return ended();
  const chosen = plan.tried.reduce((sum, { changes }) => sum + changes.length, 0);
  if (chosen === 0) {
    said.push("Nothing on those lines to break.");
    return ended();
  }
  // Every change chosen is made, unless the time the tool was given runs out first.
  const unmade = chosen - runs.length;
  const { changes, files } = plan.offered;
  if (chosen < changes) said.push(`Those lines offer ${changes} small changes${files > 1 ? ` in ${files} files` : ""}; ${chosen} ${chosen === 1 ? "was" : "were"} ${unmade > 0 ? "to be made" : "made"}${sharedOut(plan.tried.length, files)}, and \`--most ${changes}\` makes every one.`);
  if (unmade > 0) said.push(`${unmade} of the ${chosen} small ${chosen === 1 ? "change" : "changes"} to be made ${unmade === 1 ? "was" : "were"} left unmade, for want of time: what \`--within\` gave left too little for another run of the tests, which may take ${report.hang / 60_000} minutes.`);
  if (runs.length === 0) return ended();
  const missed = runs.filter((one) => !caught(one));
  const hung = runs.filter((one) => one.hung).length;
  const stopped = hung > 0 ? ` (${hung} by making the tests run on past ${report.hang / 60_000} minutes, and ${hung === 1 ? "was" : "were"} stopped)` : "";
  const did = missed.length === 0 ? "" : missed.length === 1 ? " This one did not:" : " These did not:";
  said.push(`${runs.length - missed.length} of ${runs.length} small ${runs.length === 1 ? "change" : "changes"} to those lines made a test fail${stopped}.${did}`);
  if (missed.length === 0) return ended();
  // The same change on the same line, more than once, is one row, counted.
  const rows = new Map<string, number>();
  for (const one of missed) {
    const row = `| ${code(one.file)} | ${one.line} | ${code(one.from)} → ${code(one.to)} | ${noneImport(one) ? "no test imports it" : "no test failed"}`;
    rows.set(row, (rows.get(row) ?? 0) + 1);
  }
  said.push(["| file | line | change | |", "| --- | ---: | --- | --- |", ...[...rows].map(([row, times]) => `${row}${times > 1 ? `, ${times} times` : ""} |`)].join("\n"));
  return ended();
}
