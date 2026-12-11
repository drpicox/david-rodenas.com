import { describe, expect, it } from "vitest";
import { mutationAskedOf } from "./mutationAskedOf";

/** A checkout whose git holds these commits, and whose source has changes not committed yet or none. */
const holding = (commits: readonly string[], uncommitted = false) => ({ isCommit: (word: string) => commits.includes(word), uncommitted: () => uncommitted });
const GIT = holding(["6e84775", "HEAD~1", "HEAD~2", "HEAD~3", "origin/main"]);
/** A checkout no question may be asked of. */
const UNASKED = {
  isCommit: (word: string): boolean => {
    throw new Error(`git asked whether ${word} is a commit`);
  },
  uncommitted: (): boolean => {
    throw new Error("git asked what is not committed yet");
  },
};
/** A commit's whole name, as a push hands it to the deploy. */
const WHOLE = "3f3f2b8c9d0e1f2a3b4c5d6e7f8091a2b3c4d5e6";

describe("what a command line of the mutation tool asks for", () => {
  it("asks for the lines changed since the commit given, if one is, and as many changes as the tool makes unless told otherwise", () => {
    expect(mutationAskedOf(["6e84775"], 30, GIT)).toEqual({ range: "6e84775..HEAD", only: [], most: 30 });
    expect(mutationAskedOf(["origin/main"], 30, GIT)).toEqual({ range: "origin/main..HEAD", only: [], most: 30 });
  });

  it("asks, with no commit given, for the lines not committed yet, or, where there are none, the last commit's", () => {
    expect(mutationAskedOf([], 30, holding([], true))).toEqual({ range: "HEAD", only: [], most: 30 });
    expect(mutationAskedOf([], 30, holding([], false))).toEqual({ range: "HEAD~1..HEAD", only: [], most: 30 });
  });

  /** The deploy hands the tool the commit its push started from: nothing, on a push that made a branch, and one this clone may not hold, where a push wrote over the history. */
  it("takes the last commit's lines for what the deploy hands it that names no commit here, and says so where one was asked for", () => {
    expect(mutationAskedOf(["0".repeat(40)], 30, holding([], true))).toEqual({ range: "HEAD~1..HEAD", only: [], most: 30 });
    expect(mutationAskedOf([WHOLE], 30, GIT)).toEqual({ range: "HEAD~1..HEAD", notInClone: WHOLE, only: [], most: 30 });
    expect(mutationAskedOf([WHOLE], 30, holding([WHOLE]))).toEqual({ range: `${WHOLE}..HEAD`, only: [], most: 30 });
    expect(mutationAskedOf([""], 30, holding([], true)), "a run by hand or on the deploy's schedule, which starts from no push").toEqual({ range: "HEAD", only: [], most: 30 });
  });

  /** Steps of the going-over kept a narrowed copy of the tool to break only the files their change was about, as many times as they liked. */
  it("names the files to break alone, by their paths or the end of them, or a folder's, comma-separated or flag after flag", () => {
    expect(mutationAskedOf(["--only", "parseBlueprint.ts,platform/workbench/", "HEAD~3", "--only", "./src/features/steps , OpenBlueprint.ts"], 30, GIT)).toEqual({
      range: "HEAD~3..HEAD",
      only: ["parseBlueprint.ts", "platform/workbench", "src/features/steps", "OpenBlueprint.ts"],
      most: 30,
    });
  });

  it("makes at most as many changes as asked for", () => {
    expect(mutationAskedOf(["--most", "200", "--only", "parseBlueprint.ts"], 30, GIT)).toEqual({ range: "HEAD~1..HEAD", only: ["parseBlueprint.ts"], most: 200 });
    expect(mutationAskedOf(["--most", "1"], 30, GIT)).toEqual({ range: "HEAD~1..HEAD", only: [], most: 1 });
  });

  it("takes a flag's value after an equals sign too", () => {
    expect(mutationAskedOf(["--most=5", "--only=a.ts,b.ts"], 30, GIT)).toEqual({ range: "HEAD~1..HEAD", only: ["a.ts", "b.ts"], most: 5 });
  });

  /** The deploy gives the tool three quarters of an hour and then cuts it off, and the report, written once every change is made, was lost with it. */
  it("makes changes only for as many minutes as it is given, where it is given any", () => {
    expect(mutationAskedOf(["--within", "40"], 30, GIT)).toEqual({ range: "HEAD~1..HEAD", only: [], most: 30, within: 40 });
    expect(mutationAskedOf(["6e84775", "--within=40"], 30, GIT)).toEqual({ range: "6e84775..HEAD", only: [], most: 30, within: 40 });
  });

  /** The commit is the first word that is not a flag, so `--help` was taken for one, and the help was a run of minutes over the last commit. */
  it("gives its help wherever it is asked, before anything is run or asked of git", () => {
    expect(mutationAskedOf(["--help"], 30, UNASKED)).toEqual({ help: true });
    expect(mutationAskedOf(["HEAD~2", "--most", "9", "-h"], 30, UNASKED)).toEqual({ help: true });
  });

  it("says what is wrong with a line it cannot read, rather than run what was not asked", () => {
    const wrong = (...args: string[]) => {
      const asked = mutationAskedOf(args, 30, UNASKED);
      return "problem" in asked ? asked.problem : asked;
    };
    expect(wrong("--most", "lots")).toBe("--most needs a whole number of changes, one or more, not lots.");
    expect(wrong("--most", "0")).toBe("--most needs a whole number of changes, one or more, not 0.");
    expect(wrong("--most", "2.5")).toBe("--most needs a whole number of changes, one or more, not 2.5.");
    expect(wrong("--most=")).toBe("--most needs a whole number of changes, one or more, as --most 100.");
    expect(wrong("--most")).toBe("--most needs a whole number of changes, one or more, as --most 100.");
    expect(wrong("--most", "--only", "a.ts")).toBe("--most needs a whole number of changes, one or more, as --most 100.");
    expect(wrong("--only")).toBe("--only needs the files to break, as --only parseBlueprint.ts,platform/workbench.");
    expect(wrong("--only", ", /")).toBe("--only needs the files to break, as --only parseBlueprint.ts,platform/workbench.");
    expect(wrong("--within", "soon")).toBe("--within needs a whole number of minutes, one or more, not soon.");
    expect(wrong("--within", "0")).toBe("--within needs a whole number of minutes, one or more, not 0.");
    expect(wrong("--within")).toBe("--within needs a whole number of minutes, one or more, as --within 40.");
    expect(wrong("--ONLY", "a.ts")).toBe("There is no flag --ONLY.");
    expect(wrong("HEAD~1", "HEAD~2")).toBe("The changes are counted from one commit, not from both HEAD~1 and HEAD~2.");
    expect(wrong("a.ts", "--most", "lots"), "a line that cannot be read, said before git is asked of its words").toBe("--most needs a whole number of changes, one or more, not lots.");
  });

  /** A word that names no commit was taken for one all the same, and the last commit's lines broken in place of those asked for: `--only a.ts b.ts` broke neither, and the report said nothing of it. */
  it("says a word names no commit, rather than break the last commit's lines, and how files to break are named where it may be one", () => {
    const wrong = (...args: string[]) => {
      const asked = mutationAskedOf(args, 30, GIT);
      return "problem" in asked ? asked.problem : asked;
    };
    expect(wrong("--only", "mutationPlanOf.ts", "mutantsOf.ts")).toBe(
      "There is no commit mutantsOf.ts to count the changes from: to break files alone, name them after --only, comma-separated, as --only mutationPlanOf.ts,mutantsOf.ts.",
    );
    expect(wrong("platform/workbench")).toBe("There is no commit platform/workbench to count the changes from: to break files alone, name them after --only, comma-separated, as --only platform/workbench.");
    expect(wrong("--only", "a.ts", "steps", "--most", "9")).toBe("There is no commit steps to count the changes from: to break files alone, name them after --only, comma-separated, as --only a.ts,steps.");
    expect(wrong("HEAD~1 HEAD~2")).toBe("There is no commit HEAD~1 HEAD~2 to count the changes from.");
    expect(wrong("mian")).toBe("There is no commit mian to count the changes from.");
    expect(wrong("000"), "zeros that are no commit's whole name").toBe("There is no commit 000 to count the changes from.");
  });
});
