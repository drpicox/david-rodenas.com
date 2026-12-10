import { describe, expect, it } from "vitest";
import type { DeployRun } from "./deployRunOf";
import { deployWatchedSaid } from "./deployWatchedSaid";

const COMMIT = "384e269d0c4c0b3f6f27b8f2b4d6a0e1c5f3a2b1";
const LATER = "9f1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c";
const URL = "https://github.com/drpicox/david-rodenas.com/actions/runs/4863/job/11";
const run = (status: string, conclusion: string | null): DeployRun => ({ status, conclusion, url: URL });

describe("what the agent is told of the deploy of what it pushed", () => {
  it("wakes it for nothing when the deploy landed, or gave way to a later push's that publishes it too: it hears so on its next turn", () => {
    expect(deployWatchedSaid(COMMIT, { how: "landed", run: run("completed", "success") })).toEqual({ wake: false, said: "The deploy of 384e269 has landed: what it built is published." });
    expect(deployWatchedSaid(COMMIT, { how: "replaced", by: LATER })).toEqual({ wake: false, said: "The deploy of 384e269 gave way to the deploy of a later push, 9f1c2d3, which publishes it too." });
  });

  it("wakes it when the deploy failed, saying that the site serves what it served before, and where to read why", () => {
    expect(deployWatchedSaid(COMMIT, { how: "failed", run: run("completed", "failure") })).toEqual({
      wake: true,
      said: `The deploy of 384e269 failed, so the site still serves what was published before it: ${URL}. \`gh run view 4863 --log-failed\` says why; put it right, then push.`,
    });
    expect(deployWatchedSaid(COMMIT, { how: "failed", run: run("completed", "timed_out") }).said).toContain("The deploy of 384e269 failed (timed out), so");
    expect(deployWatchedSaid(COMMIT, { how: "failed", run: { ...run("completed", "failure"), url: "" } }).said).toBe("The deploy of 384e269 failed, so the site still serves what was published before it. `gh run list --workflow deploy.yml` says where to read why; put it right, then push.");
  });

  it("wakes it when the deploy was cancelled with nothing after it, saying how to run it again", () => {
    expect(deployWatchedSaid(COMMIT, { how: "cancelled", run: run("completed", "cancelled") })).toEqual({
      wake: true,
      said: "The deploy of 384e269 was cancelled, and no later push publishes it, so the site still serves what was published before it: `gh workflow run deploy.yml` runs it again.",
    });
  });

  it("wakes it when the deploy has not landed in time, saying where it stands", () => {
    expect(deployWatchedSaid(COMMIT, { how: "late", minutes: 15, run: run("in_progress", null) })).toEqual({
      wake: true,
      said: `The deploy of 384e269 has not landed 15 minutes after the push: it is still running, ${URL}. \`gh run list --workflow deploy.yml\` says where it stands.`,
    });
    expect(deployWatchedSaid(COMMIT, { how: "late", minutes: 15, run: run("queued", null) }).said).toContain("it is still waiting its turn,");
    expect(deployWatchedSaid(COMMIT, { how: "late", minutes: 15, run: null }).said).toBe("The deploy of 384e269 has not landed 15 minutes after the push: GitHub shows no deploy of it. `gh run list --workflow deploy.yml` says where it stands.");
  });

  it("wakes it when GitHub could not be asked, saying why", () => {
    expect(deployWatchedSaid(COMMIT, { how: "unasked", why: "gh: not logged in" })).toEqual({
      wake: true,
      said: "The deploy of 384e269 could not be watched, since GitHub could not be asked (gh: not logged in): `gh run list --workflow deploy.yml` says how it went.",
    });
  });
});
