import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { rowsShownOf } from "./rowsShownOf";

const NIGHTS = parseBlueprint(['n = nights', 'fit = trend table: n y: nights', 'readout "Each decade" value: fit.per-ten'].join("\n"), aKit).blueprint;
const RAN = evaluateBlueprint(NIGHTS, aKit, { read: () => "" });

describe("the rows a step gave, shown under it", () => {
  it("are its table's first rows, as the canvas peeks at them: the made-up nights, from 2000", () => {
    const rows = rowsShownOf(aKit, "nights", RAN.get("n"));
    expect(rows).toContain("<table");
    expect(rows).toContain("2000");
  });

  it("are none for a step that gives no table, or has not given one yet", () => {
    expect(rowsShownOf(aKit, "trend", RAN.get("fit"))).toBeNull();
    expect(rowsShownOf(aKit, "nights", undefined)).toBeNull();
    expect(rowsShownOf(aKit, "nights", { state: "waiting" })).toBeNull();
    expect(rowsShownOf(aKit, "nights", { state: "done", outputs: {} }), "a run that gave no table").toBeNull();
  });
});
