/** What a command line of the mutation tool asks for: its help, what is wrong with the line, or a run. */
export type MutationAsked =
  | { readonly help: true }
  | { readonly problem: string }
  | {
      /** The commit the changed lines are counted from, or nothing: what is not committed yet, or else the last commit. */
      readonly before: string;
      /** The files to break alone, each by its path, or the end of it, or a folder's; none, for every file whose lines changed. */
      readonly only: readonly string[];
      /** How many small changes to make, at most, in all. */
      readonly most: number;
    };

const MOST_NEEDS = "--most needs a whole number of changes, one or more";
const ONLY_NEEDS = "--only needs the files to break, as --only parseBlueprint.ts,platform/workbench.";

/** The names in a list of them, as a path is written from the root or from where one stands, or with the slash a folder may end with. */
const namesIn = (list: string) =>
  list
    .split(",")
    .map((name) => name.trim().replace(/^(?:\.?\/)+|\/+$/g, ""))
    .filter(Boolean);

/**
 * What a command line of tools/mutate.mjs asks for, before anything is
 * started: the commit the changed lines are counted from, the files to break
 * alone, and how many small changes to make at most, `most` unless it says
 * otherwise; or its help, wherever it is asked; or what is wrong with the
 * line, which is said rather than a run of minutes made of what was not
 * asked. A flag's value comes after it, or after an equals sign.
 */
export function mutationAskedOf(args: readonly string[], most: number): MutationAsked {
  if (args.includes("--help") || args.includes("-h")) return { help: true };
  let before = "";
  let atMost = most;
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
    if (flag === "--only") {
      const names = namesIn(value() ?? "");
      if (names.length === 0) return { problem: ONLY_NEEDS };
      only.push(...names);
    } else if (flag === "--most") {
      const given = value();
      if (!given) return { problem: `${MOST_NEEDS}, as --most 100.` };
      if (!/^\d+$/.test(given) || Number(given) < 1) return { problem: `${MOST_NEEDS}, not ${given}.` };
      atMost = Number(given);
    } else if (flag.startsWith("-")) return { problem: `There is no flag ${flag}.` };
    else if (before) return { problem: `The changes are counted from one commit, not from both ${before} and ${arg}.` };
    else before = arg;
  }
  return { before, only, most: atMost };
}
