import { describe, expect, it } from "vitest";
import { mutationReportOf } from "./mutationReportOf";

const HANG = 180_000;
/** A change made on a line of a file, and how the tests that import it ended. */
const run = (file: string, line: number, from: string, to: string, ended: { status?: number | null; hung?: boolean; output?: string } = {}) => ({
  file,
  line,
  from,
  to,
  status: ended.status === undefined ? 1 : ended.status,
  hung: ended.hung ?? false,
  output: ended.output ?? "",
});
const caught = (file: string, line = 1) => run(file, line, "===", "!==");
const passed = (file: string, line: number, from: string, to: string) => run(file, line, from, to, { status: 0 });
/** The changes to be made, file by file, as a plan has them: those of the runs, and so many more in the last file. */
const triedOf = (runs: readonly ReturnType<typeof run>[], unmade: number) => {
  const files = new Map<string, unknown[]>();
  for (const one of runs) files.set(one.file, [...(files.get(one.file) ?? []), one]);
  if (unmade > 0) files.set("src/last.ts", Array.from({ length: unmade }, () => "unmade"));
  return [...files].map(([file, changes]) => ({ file, changes }));
};
/** What a run reports, given what it was asked, what the lines offered and which of their changes were to be made, and its runs. */
const report = (runs: readonly ReturnType<typeof run>[], asked: { range?: string; notInClone?: string; only?: readonly string[] } = {}, plan: { changes?: number; files?: number; unnamed?: readonly string[]; unmade?: number } = {}) => {
  const tried = triedOf(runs, plan.unmade ?? 0);
  return mutationReportOf({
    asked: { range: asked.range ?? "6e84775..HEAD", only: asked.only ?? [], ...(asked.notInClone ? { notInClone: asked.notInClone } : {}) },
    plan: { tried, offered: { changes: plan.changes ?? runs.length + (plan.unmade ?? 0), files: plan.files ?? tried.length }, unnamed: plan.unnamed ?? [] },
    runs,
    hang: HANG,
  }).split("\n");
};

describe("what a run of the mutation tool says, in markdown", () => {
  it("names the lines it broke, and how many of the small changes made to them a test caught", () => {
    expect(report([caught("src/a.ts"), caught("src/b.ts")])).toEqual(["### Broken on purpose: the lines 6e84775..HEAD changed", "", "2 of 2 small changes to those lines made a test fail.", ""]);
    expect(report([caught("src/a.ts")], { range: "HEAD", only: ["a.ts", "platform/workbench"] })).toEqual([
      "### Broken on purpose: the lines not committed yet changed in `a.ts` and `platform/workbench`",
      "",
      "1 of 1 small change to those lines made a test fail.",
      "",
    ]);
  });

  it("lists the changes no test caught, a row each, the same change on the same line counted, and says where no test imports the file", () => {
    const runs = [caught("src/c.ts"), passed("src/a.ts", 3, "===", "!=="), passed("src/a.ts", 3, "===", "!=="), run("src/b.ts", 7, "&&", "||", { status: 0, output: "No test files found, exiting with code 0" })];
    expect(report(runs)).toEqual([
      "### Broken on purpose: the lines 6e84775..HEAD changed",
      "",
      "1 of 4 small changes to those lines made a test fail. These did not:",
      "",
      "| file | line | change | |",
      "| --- | ---: | --- | --- |",
      "| `src/a.ts` | 3 | `===` → `!==` | no test failed, 2 times |",
      "| `src/b.ts` | 7 | `&&` → `\\|\\|` | no test imports it |",
      "",
    ]);
    expect(report([passed("src/a.ts", 3, "true", "false"), caught("src/a.ts", 4)])[2]).toBe("1 of 2 small changes to those lines made a test fail. This one did not:");
    expect(report([run("src/b.ts", 7, "&&", "||", { status: 1, output: "No test files found" })]).slice(2, 4), "however the tests ended").toEqual([
      "0 of 1 small change to those lines made a test fail. This one did not:",
      "",
    ]);
  });

  /** A change can make the tests loop for ever, and the tool stops them once they have run as long as a whole run could take: they did not pass. */
  it("counts a change whose tests ran on until they were stopped as caught, and says how many were", () => {
    expect(report([run("src/a.ts", 1, "<=", ">", { status: null, hung: true }), caught("src/a.ts", 2)])[2]).toBe(
      "2 of 2 small changes to those lines made a test fail (1 by making the tests run on past 3 minutes, and was stopped).",
    );
    expect(report([run("src/a.ts", 1, "<=", ">", { status: null, hung: true }), run("src/a.ts", 2, ">=", "<", { status: null, hung: true })])[2]).toBe(
      "2 of 2 small changes to those lines made a test fail (2 by making the tests run on past 3 minutes, and were stopped).",
    );
  });

  /** It said 1 were made, and that they were shared out among the files where there was one, or where most of them had none, without saying how many had. */
  it("says how many the lines offered where it made fewer, and how they were shared out among the files", () => {
    const made = (count: number, files: number) => Array.from({ length: count }, (_, at) => caught(`src/f${(at % files) + 1}.ts`, at + 1));
    expect(report(made(3, 1), {}, { changes: 10, files: 1 })[2]).toBe("Those lines offer 10 small changes; 3 were made, and `--most 10` makes every one.");
    expect(report(made(1, 1), {}, { changes: 10, files: 1 })[2]).toBe("Those lines offer 10 small changes; 1 was made, and `--most 10` makes every one.");
    expect(report(made(30, 3), {}, { changes: 57, files: 3 })[2]).toBe("Those lines offer 57 small changes in 3 files; 30 were made, shared out among them, and `--most 57` makes every one.");
    expect(report(made(30, 30), {}, { changes: 57, files: 40 })[2]).toBe("Those lines offer 57 small changes in 40 files; 30 were made, in 30 of them, and `--most 57` makes every one.");
    expect(report(made(1, 1), {}, { changes: 2, files: 2 })[2]).toBe("Those lines offer 2 small changes in 2 files; 1 was made, in one of them, and `--most 2` makes every one.");
    expect(report(made(3, 2), {}, { changes: 3, files: 2 })[2], "every one made").toBe("3 of 3 small changes to those lines made a test fail.");
  });

  /** It went on to say there was nothing on those lines to break, as though lines had been looked at. */
  it("says which names named no file whose lines changed, and that nothing was broken where none named one", () => {
    expect(report([caught("src/a.ts")], { only: ["a.ts", "nothing.ts"] }, { unnamed: ["nothing.ts"] }).slice(2, 5)).toEqual([
      "`nothing.ts` named no file of the source whose lines changed, tests aside.",
      "",
      "1 of 1 small change to those lines made a test fail.",
    ]);
    expect(report([], { only: ["nothing.ts", "steps"] }, { unnamed: ["nothing.ts", "steps"] })).toEqual([
      "### Broken on purpose: the lines 6e84775..HEAD changed in `nothing.ts` and `steps`",
      "",
      "`nothing.ts` and `steps` named no file of the source whose lines changed, tests aside, so nothing was broken.",
      "",
    ]);
    expect(report([], { only: ["kept.ts", "nothing.ts"] }, { unnamed: ["nothing.ts"] }).slice(2), "a file named whose lines offer nothing").toEqual([
      "`nothing.ts` named no file of the source whose lines changed, tests aside.",
      "",
      "Nothing on those lines to break.",
      "",
    ]);
    expect(report([]).slice(2)).toEqual(["Nothing on those lines to break.", ""]);
  });

  /** The deploy gives the tool three quarters of an hour and then cuts it off, and the report, written once every change is made, was lost with it: none is begun now that could end past the minutes it is given. */
  it("says how many of the changes to be made were left unmade for want of time, and how many of those made a test caught", () => {
    expect(report([caught("src/a.ts")], {}, { unmade: 2 })).toEqual([
      "### Broken on purpose: the lines 6e84775..HEAD changed",
      "",
      "2 of the 3 small changes to be made were left unmade, for want of time: what `--within` gave left too little for another run of the tests, which may take 3 minutes.",
      "",
      "1 of 1 small change to those lines made a test fail.",
      "",
    ]);
    expect(report([caught("src/a.ts")], {}, { unmade: 1, changes: 10, files: 2 }).slice(2, 5)).toEqual([
      "Those lines offer 10 small changes in 2 files; 2 were to be made, shared out among them, and `--most 10` makes every one.",
      "",
      "1 of the 2 small changes to be made was left unmade, for want of time: what `--within` gave left too little for another run of the tests, which may take 3 minutes.",
    ]);
    expect(report([], {}, { unmade: 2 }).slice(2), "none made").toEqual([
      "2 of the 2 small changes to be made were left unmade, for want of time: what `--within` gave left too little for another run of the tests, which may take 3 minutes.",
      "",
    ]);
    expect(report([], {}, { unmade: 1 })[2]).toBe("1 of the 1 small change to be made was left unmade, for want of time: what `--within` gave left too little for another run of the tests, which may take 3 minutes.");
  });

  /** The deploy hands the tool the commit its push started from, which a clone does not hold where the push wrote over the history. */
  it("says the lines are the last commit's where the commit they were to be counted from is not in this clone", () => {
    expect(report([caught("src/a.ts")], { range: "HEAD~1..HEAD", notInClone: "3f3f2b8c9d0e1f2a3b4c5d6e7f8091a2b3c4d5e6" }).slice(0, 4)).toEqual([
      "### Broken on purpose: the lines HEAD~1..HEAD changed",
      "",
      "The commit the lines were to be counted from, `3f3f2b8`, is not in this clone, as one a push wrote over is not: these are the last commit's lines.",
      "",
    ]);
  });
});
