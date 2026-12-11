import { describe, expect, it } from "vitest";
import type { Card } from "./cardsOf";
import { runToldOf } from "./runToldOf";

const figure = (said: string) => ({ html: "<svg></svg>", figure: { said } });
const painted = (node: string, said = "1"): Card => ({ node, title: node, painting: figure(said) });
const failing: Card = { node: "bars", title: "Bars", problem: "Needs a table." };
const heldBack: Card = { node: "bars", title: "Bars", held: { node: "keep", title: "Keep", kind: "keep", result: undefined } };

describe("what a run, after the reader's own edit, did to the board that is counted", () => {
  it("moved an answer where a picture that stood painted shows another figure or picture", () => {
    expect(runToldOf([painted("mean", "1")], [painted("mean", "2")], new Set(["mean"]))).toEqual({ moved: true, trouble: false });
    expect(runToldOf([{ ...failing, node: "mean", was: figure("1") }], [painted("mean", "2")], new Set(["mean"])), "kept greyed before").toEqual({ moved: true, trouble: false });
  });

  it("moved none where what changed was not there to be read before, is no answer, or did not change", () => {
    const unpainted: Card = { node: "mean", title: "Mean" };
    expect(runToldOf([unpainted], [painted("mean")], new Set(["mean"])), "new to the board").toEqual({ moved: false, trouble: false });
    expect(runToldOf([painted("note")], [{ ...painted("note", "2"), note: true }], new Set(["note"])), "a note").toEqual({ moved: false, trouble: false });
    expect(runToldOf([painted("mean")], [painted("mean")], new Set()), "the same").toEqual({ moved: false, trouble: false });
  });

  it("brought trouble where a picture fails, or is held back, that did not before: new to the board, or painted", () => {
    expect(runToldOf([painted("bars")], [failing], new Set(["bars"]))).toEqual({ moved: false, trouble: true });
    expect(runToldOf([painted("bars")], [heldBack], new Set(["bars"]))).toEqual({ moved: false, trouble: true });
    expect(runToldOf([], [failing], new Set(["bars"])), "a picture added").toEqual({ moved: false, trouble: true });
  });

  it("brought none where the picture failed already, or waits for a file", () => {
    expect(runToldOf([failing], [{ ...failing, problem: "Another." }], new Set(["bars"]))).toEqual({ moved: false, trouble: false });
    expect(runToldOf([heldBack], [failing], new Set(["bars"]))).toEqual({ moved: false, trouble: false });
    const waiting: Card = { node: "bars", title: "Bars", waiting: true };
    expect(runToldOf([painted("bars")], [waiting], new Set())).toEqual({ moved: false, trouble: false });
  });
});
