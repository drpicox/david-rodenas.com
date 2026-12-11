import { describe, expect, it } from "vitest";
import { mutationPlanOf } from "./mutationPlanOf";

/** Files whose changed lines offer so many small changes each, named after their file and counted from one. */
const offering = (counts: Readonly<Record<string, number>>) => Object.entries(counts).map(([file, count]) => ({ file, changes: Array.from({ length: count }, (_, at) => `${file} ${at + 1}`) }));
/** How many changes each file is to have made. */
const shares = (plan: ReturnType<typeof mutationPlanOf<string>>) => Object.fromEntries(plan.tried.map(({ file, changes }) => [file, changes.length]));

describe("which of the small changes the changed lines offer a run of the mutation tool makes", () => {
  it("makes every one, where they are no more than it makes", () => {
    const plan = mutationPlanOf(offering({ "src/a.ts": 2, "src/b.ts": 3 }), { only: [], most: 30 });
    expect(plan.tried).toEqual([
      { file: "src/a.ts", changes: ["src/a.ts 1", "src/a.ts 2"] },
      { file: "src/b.ts", changes: ["src/b.ts 1", "src/b.ts 2", "src/b.ts 3"] },
    ]);
    expect(plan.offered).toEqual({ changes: 5, files: 2 });
  });

  /** Thirty were shared evenly among the files, each its part of them, so that what a file with fewer could not use was never made. */
  it("shares the changes out one at a time to each file in turn, so that a file with few leaves the rest to those with more", () => {
    expect(shares(mutationPlanOf(offering({ "src/a.ts": 2, "src/b.ts": 40, "src/c.ts": 40 }), { only: [], most: 30 }))).toEqual({ "src/a.ts": 2, "src/b.ts": 14, "src/c.ts": 14 });
    expect(shares(mutationPlanOf(offering({ "src/a.ts": 2, "src/b.ts": 40, "src/c.ts": 0 }), { only: [], most: 31 }))).toEqual({ "src/a.ts": 2, "src/b.ts": 29 });
  });

  it("chooses a file's own changes spread over what there is: the first, the last, and evenly between", () => {
    expect(mutationPlanOf(offering({ "src/a.ts": 10 }), { only: [], most: 3 }).tried).toEqual([{ file: "src/a.ts", changes: ["src/a.ts 1", "src/a.ts 6", "src/a.ts 10"] }]);
    expect(mutationPlanOf(offering({ "src/a.ts": 10 }), { only: [], most: 1 }).tried).toEqual([{ file: "src/a.ts", changes: ["src/a.ts 1"] }]);
  });

  /** One change for each file, however many the files, set no bound on a push of hundreds of them, which could run past the time the deploy gives the tool and then say nothing at all. */
  it("makes no more than it is asked, however many the files: where they are more, one each in files spread evenly over them", () => {
    const tenFiles = Object.fromEntries(Array.from({ length: 10 }, (_, at) => [`src/f${at + 1}.ts`, 2]));
    expect(shares(mutationPlanOf(offering(tenFiles), { only: [], most: 3 }))).toEqual({ "src/f1.ts": 1, "src/f6.ts": 1, "src/f10.ts": 1 });
    expect(shares(mutationPlanOf(offering(tenFiles), { only: [], most: 13 }))).toEqual({ "src/f1.ts": 2, "src/f2.ts": 1, "src/f3.ts": 1, "src/f4.ts": 1, "src/f5.ts": 1, "src/f6.ts": 2, "src/f7.ts": 1, "src/f8.ts": 1, "src/f9.ts": 1, "src/f10.ts": 2 });
  });

  it("breaks only the files named: by their paths, or the end of them, or a folder's, whole names between slashes", () => {
    const changed = offering({
      "src/platform/blueprint/parseBlueprint.ts": 1,
      "src/platform/blueprint/reparseBlueprint.ts": 1,
      "src/platform/workbench/OpenBlueprint.ts": 1,
      "src/platform/workbench/browser/Workbench.ts": 1,
      "src/features/steps/stepsOf.ts": 1,
    });
    expect(mutationPlanOf(changed, { only: ["parseBlueprint.ts", "platform/workbench"], most: 30 }).tried.map(({ file }) => file)).toEqual([
      "src/platform/blueprint/parseBlueprint.ts",
      "src/platform/workbench/OpenBlueprint.ts",
      "src/platform/workbench/browser/Workbench.ts",
    ]);
    expect(mutationPlanOf(changed, { only: ["src/features/steps/stepsOf.ts"], most: 30 }).tried.map(({ file }) => file)).toEqual(["src/features/steps/stepsOf.ts"]);
  });

  /** A name that names nothing would leave the tool saying there is nothing on those lines to break, as the narrowed copy of it the steps kept did. */
  it("says which names name no file whose lines changed, and none that name one, though its lines offer nothing to break", () => {
    const plan = mutationPlanOf(offering({ "src/platform/blueprint/parseBlueprint.ts": 3, "src/features/steps/stepsOf.ts": 0 }), { only: ["stepsOf.ts", "Blueprint.ts", "blueprint/parse", "steps"], most: 30 });
    expect(plan.unnamed).toEqual(["Blueprint.ts", "blueprint/parse"]);
    expect(plan.tried).toEqual([]);
    expect(plan.offered).toEqual({ changes: 0, files: 0 });
  });

  /** The report says how many the lines offer, and in how many files, where fewer are made. */
  it("counts what the files named offer, made or not, and the files that offer any", () => {
    const plan = mutationPlanOf(offering({ "src/a.ts": 20, "src/b.ts": 37, "src/c.ts": 5, "src/d.ts": 0 }), { only: ["a.ts", "b.ts", "d.ts"], most: 30 });
    expect(plan.offered).toEqual({ changes: 57, files: 2 });
    expect(shares(plan)).toEqual({ "src/a.ts": 15, "src/b.ts": 15 });
  });
});
