import { describe, expect, it } from "vitest";
import { notesPlanOf } from "./notesPlanOf";

const MINUTE = 60_000;
const COMMIT = 1_000 * MINUTE;

describe("what is done with the notes the check writes, when a file is edited", () => {
  it("reads them when they were written since HEAD last moved, and leaves them be", () => {
    expect(notesPlanOf({ writtenAt: COMMIT + 1, headMovedAt: COMMIT, now: COMMIT + 5 * MINUTE })).toEqual({ read: true, refresh: false });
  });

  it("does not read them when a commit came after them, and has them written again", () => {
    expect(notesPlanOf({ writtenAt: COMMIT - 1, headMovedAt: COMMIT, now: COMMIT + 1 })).toEqual({ read: false, refresh: true });
  });

  it("has them written when there are none yet", () => {
    expect(notesPlanOf({ headMovedAt: COMMIT, now: COMMIT + 1 })).toEqual({ read: false, refresh: true });
  });

  it("does not start them again while the rewriting begun since the commit may still be under way", () => {
    expect(notesPlanOf({ writtenAt: COMMIT - 1, headMovedAt: COMMIT, refreshStartedAt: COMMIT + 1, now: COMMIT + 10_000 })).toEqual({ read: false, refresh: false });
  });

  it("starts them again when the rewriting begun before the commit, or long enough ago to have failed", () => {
    expect(notesPlanOf({ writtenAt: COMMIT - 2, headMovedAt: COMMIT, refreshStartedAt: COMMIT - 1, now: COMMIT + 1 }).refresh).toBe(true);
    expect(notesPlanOf({ writtenAt: COMMIT - 2, headMovedAt: COMMIT, refreshStartedAt: COMMIT + 1, now: COMMIT + 2 * MINUTE }).refresh).toBe(true);
  });
});
