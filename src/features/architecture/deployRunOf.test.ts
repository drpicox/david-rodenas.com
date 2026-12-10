import { describe, expect, it } from "vitest";
import { deployRunOf } from "./deployRunOf";

const RUNS = "https://github.com/drpicox/david-rodenas.com/actions/runs";
/** A check GitHub keeps of a commit: one for each job of each run of its workflows, as its API gives it. */
const check = (id: number, name: string, status: string, conclusion: string | null) => ({ id, name, status, conclusion, html_url: `${RUNS}/4863/job/${id}` });

describe("the deploy of a commit, as GitHub's checks of it have it", () => {
  it("is the check of the job that deploys, as it stands", () => {
    const checks = { total_count: 2, check_runs: [check(12, "reports", "in_progress", null), check(11, "deploy", "completed", "success")] };
    expect(deployRunOf(checks, "deploy")).toEqual({ status: "completed", conclusion: "success", url: `${RUNS}/4863/job/11` });
    expect(deployRunOf({ check_runs: [check(11, "deploy", "queued", null)] }, "deploy")).toEqual({ status: "queued", conclusion: null, url: `${RUNS}/4863/job/11` });
  });

  it("is the latest, when the job ran again", () => {
    const checks = { check_runs: [check(11, "deploy", "completed", "failure"), check(31, "deploy", "in_progress", null), check(21, "deploy", "completed", "cancelled")] };
    expect(deployRunOf(checks, "deploy")?.url).toBe(`${RUNS}/4863/job/31`);
  });

  it("is none while GitHub has none yet, its run being made a moment after the push, or when what it says is something else", () => {
    expect(deployRunOf({ total_count: 0, check_runs: [] }, "deploy")).toBeNull();
    expect(deployRunOf({ check_runs: [check(12, "reports", "queued", null)] }, "deploy")).toBeNull();
    expect(deployRunOf({ message: "Not Found" }, "deploy")).toBeNull();
    expect(deployRunOf(null, "deploy")).toBeNull();
    expect(deployRunOf({ check_runs: [{ id: 11, name: "deploy" }] }, "deploy")).toBeNull();
  });
});
