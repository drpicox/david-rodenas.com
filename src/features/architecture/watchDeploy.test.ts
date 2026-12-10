import { describe, expect, it } from "vitest";
import type { DeployRun } from "./deployRunOf";
import { watchDeploy } from "./watchDeploy";

const COMMIT = "384e269d0c4c0b3f6f27b8f2b4d6a0e1c5f3a2b1";
const LATER = "9f1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c";
const URL = "https://github.com/drpicox/david-rodenas.com/actions/runs/4863/job/11";
const running: DeployRun = { status: "in_progress", conclusion: null, url: URL };
const ended = (conclusion: string): DeployRun => ({ status: "completed", conclusion, url: URL });
/** When the site last changed, as it says before a deploy lands, and after. */
const BEFORE = "Thu, 10 Dec 2026 19:42:50 GMT";
const AFTER = "Thu, 10 Dec 2026 19:48:10 GMT";

/**
 * The site and GitHub, answering as they are told to at each minute since
 * the push, on a clock that moves only while the watch waits; and the
 * minutes at which GitHub was asked.
 */
function world(answers: {
  readonly site?: (minute: number) => string | null;
  readonly deploy?: (minute: number) => DeployRun | null;
  readonly refused?: (minute: number) => string | null;
  readonly main?: string | null;
}) {
  let now = 0;
  const minute = () => now / 60_000;
  const asked: number[] = [];
  const watching = {
    now: () => now,
    wait: async (ms: number) => {
      now += ms;
    },
    modified: async () => (answers.site ?? (() => BEFORE))(minute()),
    deployOf: async (commit: string) => {
      expect(commit).toBe(COMMIT);
      asked.push(Math.round(minute() * 100) / 100);
      const refused = answers.refused?.(minute());
      if (refused) throw new Error(refused);
      return (answers.deploy ?? (() => running))(minute());
    },
    mainOf: async () => {
      if (answers.main === null) throw new Error("could not read from remote repository");
      return answers.main ?? COMMIT;
    },
  };
  return { watching, asked };
}

describe("the watch, after a push, over the deploy of what it sent to main", () => {
  it("ends when GitHub says the deploy passed, asked as soon as the site changes", async () => {
    const { watching, asked } = world({ deploy: (minute) => (minute < 5 ? running : ended("success")), site: (minute) => (minute < 5.3 ? BEFORE : AFTER) });
    expect(await watchDeploy(COMMIT, watching)).toEqual({ how: "landed", run: ended("success") });
    expect(asked).toEqual([4, 5.33]);
  });

  it("asks GitHub whenever the site changes, as another push's deploy lands, and four minutes after it last asked, never more often else", async () => {
    const { watching, asked } = world({ deploy: (minute) => (minute < 9 ? running : ended("success")), site: (minute) => (minute < 2 ? BEFORE : minute < 9.5 ? AFTER : "Thu, 10 Dec 2026 19:52:30 GMT") });
    expect((await watchDeploy(COMMIT, watching)).how).toBe("landed");
    expect(asked).toEqual([2, 6, 9.67]);
  });

  it("counts the site as changed only when it says a later time than it ever did: an edge of its cache may still say an earlier one", async () => {
    const { watching, asked } = world({ deploy: (minute) => (minute < 7 ? running : ended("success")), site: (minute) => (Math.round(minute * 3) % 2 === 0 ? AFTER : BEFORE) });
    expect((await watchDeploy(COMMIT, watching)).how).toBe("landed");
    expect(asked).toEqual([4, 8]);
  });

  it("takes the first time the site says, when it could not be read before, for where it stands, not for a change", async () => {
    const { watching, asked } = world({ deploy: (minute) => (minute < 6 ? running : ended("success")), site: (minute) => (minute < 2 ? null : AFTER) });
    expect((await watchDeploy(COMMIT, watching)).how).toBe("landed");
    expect(asked).toEqual([4, 8]);
  });

  it("counts any other time the site says as a change, when it says it in a way that cannot be read as a time", async () => {
    const { watching, asked } = world({ deploy: (minute) => (minute < 5 ? running : ended("success")), site: (minute) => (minute < 5.3 ? "the first" : "the second") });
    expect((await watchDeploy(COMMIT, watching)).how).toBe("landed");
    expect(asked).toEqual([4, 5.33]);
  });

  it("goes on with GitHub alone when the site cannot be read", async () => {
    const { watching, asked } = world({ deploy: (minute) => (minute < 6 ? running : ended("success")), site: () => null });
    expect((await watchDeploy(COMMIT, watching)).how).toBe("landed");
    expect(asked).toEqual([4, 8]);
  });

  it("finds the deploy failed the first time GitHub is asked after it did, though the site never changed", async () => {
    const { watching, asked } = world({ deploy: (minute) => (minute < 3 ? running : ended("failure")) });
    expect(await watchDeploy(COMMIT, watching)).toEqual({ how: "failed", run: ended("failure") });
    expect(asked).toEqual([4]);
  });

  it("counts any end but passing, or being cancelled, as failing: running out of time, or never starting", async () => {
    for (const conclusion of ["timed_out", "startup_failure", "action_required"]) expect(await watchDeploy(COMMIT, world({ deploy: () => ended(conclusion) }).watching)).toEqual({ how: "failed", run: ended(conclusion) });
  });

  it("finds a deploy cancelled as one that gave way to a later push's, which publishes what was pushed too, when main has moved on", async () => {
    expect(await watchDeploy(COMMIT, world({ deploy: () => ended("cancelled"), main: LATER }).watching)).toEqual({ how: "replaced", by: LATER });
  });

  it("finds a deploy cancelled with nothing after it to publish what was pushed, when main is still there, or cannot be read", async () => {
    expect(await watchDeploy(COMMIT, world({ deploy: () => ended("cancelled") }).watching)).toEqual({ how: "cancelled", run: ended("cancelled") });
    expect(await watchDeploy(COMMIT, world({ deploy: () => ended("cancelled"), main: null }).watching)).toEqual({ how: "cancelled", run: ended("cancelled") });
  });

  it("ends fifteen minutes after the push with a deploy that has not landed, asking GitHub every four and once more at the end", async () => {
    const { watching, asked } = world({ deploy: () => running });
    expect(await watchDeploy(COMMIT, watching)).toEqual({ how: "late", minutes: 15, run: running });
    expect(asked).toEqual([4, 8, 12, 15]);
    expect(await watchDeploy(COMMIT, world({ deploy: () => null }).watching), "GitHub with no deploy of it at all").toEqual({ how: "late", minutes: 15, run: null });
  });

  it("says GitHub could not be asked when it never could, and keeps the last it said when it could before", async () => {
    const { watching, asked } = world({ refused: () => "gh: not logged in" });
    expect(await watchDeploy(COMMIT, watching)).toEqual({ how: "unasked", why: "gh: not logged in" });
    expect(asked).toEqual([4, 8, 12, 15]);
    expect(await watchDeploy(COMMIT, world({ refused: (minute) => (minute > 10 ? "gh: timed out" : null) }).watching)).toEqual({ how: "late", minutes: 15, run: running });
  });
});
