import { describe, expect, it } from "vitest";
import { mutationAskedOf } from "./mutationAskedOf";

describe("what a command line of the mutation tool asks for", () => {
  it("asks for the lines changed since the commit given, if one is, and as many changes as the tool makes unless told otherwise", () => {
    expect(mutationAskedOf([], 30)).toEqual({ before: "", only: [], most: 30 });
    expect(mutationAskedOf(["6e84775"], 30)).toEqual({ before: "6e84775", only: [], most: 30 });
  });

  /** Steps of the going-over kept a narrowed copy of the tool to break only the files their change was about, as many times as they liked. */
  it("names the files to break alone, by their paths or the end of them, or a folder's, comma-separated or flag after flag", () => {
    expect(mutationAskedOf(["--only", "parseBlueprint.ts,platform/workbench/", "HEAD~3", "--only", "./src/features/steps , OpenBlueprint.ts"], 30)).toEqual({
      before: "HEAD~3",
      only: ["parseBlueprint.ts", "platform/workbench", "src/features/steps", "OpenBlueprint.ts"],
      most: 30,
    });
  });

  it("makes at most as many changes as asked for", () => {
    expect(mutationAskedOf(["--most", "200", "--only", "parseBlueprint.ts"], 30)).toEqual({ before: "", only: ["parseBlueprint.ts"], most: 200 });
    expect(mutationAskedOf(["--most", "1"], 30)).toEqual({ before: "", only: [], most: 1 });
  });

  it("takes a flag's value after an equals sign too", () => {
    expect(mutationAskedOf(["--most=5", "--only=a.ts,b.ts"], 30)).toEqual({ before: "", only: ["a.ts", "b.ts"], most: 5 });
  });

  /** The commit is the first word that is not a flag, so `--help` was taken for one, and the help was a run of minutes over the last commit. */
  it("gives its help wherever it is asked, before anything is run", () => {
    expect(mutationAskedOf(["--help"], 30)).toEqual({ help: true });
    expect(mutationAskedOf(["HEAD~2", "--most", "9", "-h"], 30)).toEqual({ help: true });
  });

  it("says what is wrong with a line it cannot read, rather than run what was not asked", () => {
    const wrong = (...args: string[]) => {
      const asked = mutationAskedOf(args, 30);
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
    expect(wrong("--ONLY", "a.ts")).toBe("There is no flag --ONLY.");
    expect(wrong("HEAD~1", "HEAD~2")).toBe("The changes are counted from one commit, not from both HEAD~1 and HEAD~2.");
  });
});
