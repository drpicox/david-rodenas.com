import { describe, expect, it } from "vitest";
import { footOf } from "./footOf";

describe("the line at a node's foot", () => {
  it("says what came out, or why nothing did", () => {
    expect(footOf({ state: "done", inputs: {}, outputs: {}, settled: {}, said: "420 rows", key: [] }, "x")).toEqual({ said: "420 rows", trouble: false });
    expect(footOf({ state: "failed", inputs: {}, message: "y: the table has no column rain", key: [] }, "x")).toEqual({ said: "y: the table has no column rain", trouble: true });
    expect(footOf({ state: "waiting", path: "/data/a.json" }, "x").said).toBe("fetching its data…");
    expect(footOf({ state: "unknown" }, "teleport")).toEqual({ said: "there is no kind of node called teleport", trouble: true });
    expect(footOf(undefined, "x").said).toBe("");
  });

  /**
   * A node held back said "waits for spanned", the name the text gives the
   * node before it, which a reader never sees; and it said so whether that
   * one was fetching a file or could not run at all.
   */
  it("names the node that holds it back by the title a reader knows it by, waiting for it while it fetches a file, held back by it when it cannot run", () => {
    expect(footOf({ state: "blocked", by: "trend" }, "readout", "Trend")).toEqual({ said: "held back by Trend", trouble: false });
    expect(footOf({ state: "blocked", by: "days", fetching: "/data/weather/WU.json" }, "bars", "Weather by day").said).toBe("waits for Weather by day");
  });

  it("says what a node lacks as what a reader does about it: choose where it reads from", () => {
    expect(footOf({ state: "missing", pins: ["table"] }, "x")).toEqual({ said: "choose where it reads its table from", trouble: true });
    expect(footOf({ state: "missing", pins: ["left", "right"] }, "join").said).toBe("choose where it reads its left and right from");
  });
});
