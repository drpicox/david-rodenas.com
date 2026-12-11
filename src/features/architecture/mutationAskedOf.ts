/** What a command line of the mutation tool asks for: its help, what is wrong with the line, or a run. */
export type MutationAsked =
  | { readonly help: true }
  | { readonly problem: string }
  | {
      /** The lines to break, as git diff is asked for them: those changed since a commit (`6e84775..HEAD`), those not committed yet (`HEAD`), or the last commit's (`HEAD~1..HEAD`). */
      readonly range: string;
      /** The commit the lines were to be counted from, where this clone does not hold it, and the last commit's are broken instead. */
      readonly notInClone?: string;
      /** The files to break alone, each by its path, or the end of it, or a folder's; none, for every file whose lines changed. */
      readonly only: readonly string[];
      /** How many small changes to make, at most, in all. */
      readonly most: number;
      /** How many minutes the changes may take in all, where a limit is given: none is begun that could end after them, so that the report is written in time. */
      readonly within?: number;
    };

/** What git says of the checkout the tool is run in. */
export interface MutationGit {
  /** Whether a word names a commit this clone holds. */
  isCommit(word: string): boolean;
  /** Whether the source has changes not committed yet. */
  uncommitted(): boolean;
}

/** The flags that take a whole number, one or more: what they count, and how one is written. */
const WHOLE_NUMBERS: ReadonlyMap<string, { readonly of: string; readonly as: string }> = new Map([
  ["--most", { of: "changes", as: "--most 100" }],
  ["--within", { of: "minutes", as: "--within 40" }],
]);
const ONLY_NEEDS = "--only needs the files to break, as --only parseBlueprint.ts,platform/workbench.";
/** A commit's whole name, as a push hands it to the deploy: forty hexadecimal digits, or sixty-four where git names them longer. */
const WHOLE_NAME = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
/** What a push that made a branch started from: nothing, written as a whole name of zeros. */
const NOTHING = /^(?:0{40}|0{64})$/;

/** The names in a list of them, as a path is written from the root or from where one stands, or with the slash a folder may end with. */
const namesIn = (list: string) =>
  list
    .split(",")
    .map((name) => name.trim().replace(/^(?:\.?\/)+|\/+$/g, ""))
    .filter(Boolean);

/**
 * The lines changed since the commit a line asks for, or without one, those
 * not committed yet, or else the last commit's; or nothing, where the word
 * names no commit. Only what the deploy hands the tool falls back on the
 * last commit's lines: nothing, from a push that made a branch, or a whole
 * name this clone does not hold, from a push that wrote over the history.
 * A word written by hand that names no commit is more likely a file meant
 * for `--only`, and breaking the last commit's lines in its place would
 * answer, at length, what was not asked.
 */
function linesOf(before: string, git: MutationGit): { readonly range: string; readonly notInClone?: string } | undefined {
  if (!before) return { range: git.uncommitted() ? "HEAD" : "HEAD~1..HEAD" };
  if (NOTHING.test(before)) return { range: "HEAD~1..HEAD" };
  if (git.isCommit(before)) return { range: `${before}..HEAD` };
  if (WHOLE_NAME.test(before)) return { range: "HEAD~1..HEAD", notInClone: before };
  return undefined;
}

/**
 * What a command line of tools/mutate.mjs asks for, before anything is
 * started: the lines to break, the files to break alone, how many small
 * changes to make at most, `most` unless it says otherwise, and for how many
 * minutes, if it says; or its help,
 * wherever it is asked; or what is wrong with the line, which is said rather
 * than a run of minutes made of what was not asked. A flag's value comes
 * after it, or after an equals sign; the commit is the one word that is no
 * flag's, and git is asked of it only once the rest of the line reads.
 */
export function mutationAskedOf(args: readonly string[], most: number, git: MutationGit): MutationAsked {
  if (args.includes("--help") || args.includes("-h")) return { help: true };
  let before = "";
  const numbers = new Map<string, number>();
  const only: string[] = [];
  for (let at = 0; at < args.length; at += 1) {
    const arg = args[at] ?? "";
    const equals = arg.startsWith("--") ? arg.indexOf("=") : -1;
    const flag = equals < 0 ? arg : arg.slice(0, equals);
    // A value is what follows an equals sign, or else the next word, unless that is a flag of its own.
    const value = (): string | undefined => {
      if (equals >= 0) return arg.slice(equals + 1);
      const next = args[at + 1];
      if (next === undefined || next.startsWith("-")) return undefined;
      at += 1;
      return next;
    };
    const whole = WHOLE_NUMBERS.get(flag);
    if (flag === "--only") {
      const names = namesIn(value() ?? "");
      if (names.length === 0) return { problem: ONLY_NEEDS };
      only.push(...names);
    } else if (whole) {
      const given = value();
      const needs = `${flag} needs a whole number of ${whole.of}, one or more`;
      if (!given) return { problem: `${needs}, as ${whole.as}.` };
      if (!/^\d+$/.test(given) || Number(given) < 1) return { problem: `${needs}, not ${given}.` };
      numbers.set(flag, Number(given));
    } else if (flag.startsWith("-")) return { problem: `There is no flag ${flag}.` };
    else if (before) return { problem: `The changes are counted from one commit, not from both ${before} and ${arg}.` };
    else before = arg;
  }
  const lines = linesOf(before, git);
  const within = numbers.get("--within");
  if (lines) return { ...lines, only, most: numbers.get("--most") ?? most, ...(within ? { within } : {}) };
  // A file is written with a dot or a slash, and one meant for --only may be written as a second word after it.
  const meantForOnly = only.length > 0 || /[./]/.test(before);
  const named = meantForOnly ? `: to break files alone, name them after --only, comma-separated, as --only ${[...only, before].join(",")}` : "";
  return { problem: `There is no commit ${before} to count the changes from${named}.` };
}
