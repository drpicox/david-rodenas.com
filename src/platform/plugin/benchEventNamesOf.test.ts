import { describe, expect, it } from "vitest";
import type { Bench } from "./Bench";
import { BENCH_EVENTS } from "./BENCH_EVENTS";
import { benchEventNamesOf } from "./benchEventNamesOf";
import type { Feature } from "./Feature";

const bench = (): Bench => ({ element: {} as HTMLElement, placed() {}, wake() {}, open() {}, ask() {}, stop() {} });
const FEATURES: Feature[] = [{ name: "plain", flags: [{ name: "plain", description: "" }] }, { name: "portfolio", flags: [{ name: "portfolio", description: "", trial: 0.5 }] }, { name: "steps", flags: [{ name: "steps", description: "", trial: 0.5 }], benches: { steps: bench } }];

describe("the names what a reader does at a bench is counted under", () => {
  it("are, for a reader in no trial, the event under the blueprints' own name, and that alone", () => {
    const named = benchEventNamesOf(FEATURES, []);
    expect(named("step-feeds-answer")).toEqual(["blueprint-step-feeds-answer"]);
    expect(named("woke-canvas")).toEqual(["blueprint-woke-canvas"]);
  });

  it("are, for a reader in the trial of a bench, the same and the same again under the side of it they were drawn", () => {
    expect(benchEventNamesOf(FEATURES, [{ name: "steps", on: true }])("dial")).toEqual(["blueprint-dial", "steps-on-blueprint-dial"]);
    expect(benchEventNamesOf(FEATURES, [{ name: "steps", on: false }])("woke-canvas")).toEqual(["blueprint-woke-canvas", "steps-off-blueprint-woke-canvas"]);
  });

  it("are not counted again under a trial that changes no bench: it would say nothing of the blueprints", () => {
    expect(benchEventNamesOf(FEATURES, [{ name: "portfolio", on: true }])("undo")).toEqual(["blueprint-undo"]);
  });

  it("count every event of the list, and the waking of the canvas or of a bench a feature brings", () => {
    const named = benchEventNamesOf(FEATURES, []);
    expect(BENCH_EVENTS.map((what) => named(what))).toEqual(BENCH_EVENTS.map((what) => [`blueprint-${what}`]));
    expect(named("woke-steps")).toEqual(["blueprint-woke-steps"]);
  });

  it("are none for anything else, so that no name carries a title, a word typed, a station or an id", () => {
    const named = benchEventNamesOf(FEATURES, [{ name: "steps", on: true }]);
    for (const what of ["Hot nights", "X4", "keep-2", "woke-Hot nights", "woke-", "woke-plain", "dial-X4", "", "blueprint-dial"]) expect(named(what), what).toEqual([]);
  });
});
