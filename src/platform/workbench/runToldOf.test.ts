import { describe, expect, it } from "vitest";
import type { Card } from "./cardsOf";
import { runToldOf } from "./runToldOf";

const figure = (said: string) => ({ html: "<svg></svg>", figure: { said } });
const painted = (node: string, said = "1"): Card => ({ node, title: node, painting: figure(said) });
const failing: Card = { node: "bars", title: "Bars", problem: "Needs a table." };
const heldBack: Card = { node: "bars", title: "Bars", held: { node: "keep", title: "Keep", kind: "keep", result: undefined } };

describe("what a run, after the reader's own edit, did to the board that is counted", () => {
  it("moved the answers of the pictures that stood painted, or greyed with the last they painted, and show another figure or picture", () => {
    expect(runToldOf([painted("mean", "1"), painted("bars")], [painted("mean", "2"), painted("bars")])).toEqual({ moved: new Set(["mean"]), trouble: false });
    expect(runToldOf([{ ...failing, node: "mean", was: figure("1") }], [painted("mean", "2")]), "kept greyed before").toEqual({ moved: new Set(["mean"]), trouble: false });
  });

  it("moved none where what is painted was not there to be read before, is no answer, or is what stood: painted again as it was greyed, a step before it mended", () => {
    const unpainted: Card = { node: "mean", title: "Mean" };
    expect(runToldOf([unpainted], [painted("mean")]), "new to the board").toEqual({ moved: new Set(), trouble: false });
    expect(runToldOf([painted("note")], [{ ...painted("note", "2"), note: true }]), "a note").toEqual({ moved: new Set(), trouble: false });
    expect(runToldOf([painted("mean")], [painted("mean")]), "the same").toEqual({ moved: new Set(), trouble: false });
    expect(runToldOf([{ ...failing, node: "mean", was: figure("1") }], [painted("mean", "1")]), "mended").toEqual({ moved: new Set(), trouble: false });
  });

  it("brought trouble where a picture that stood, and did not fail, nor was held back, does now", () => {
    expect(runToldOf([painted("bars")], [failing])).toEqual({ moved: new Set(), trouble: true });
    expect(runToldOf([painted("bars")], [heldBack])).toEqual({ moved: new Set(), trouble: true });
    const greyed: Card = { node: "bars", title: "Bars", waiting: true, was: figure("1") };
    expect(runToldOf([greyed], [failing]), "greyed while its file came").toEqual({ moved: new Set(), trouble: true });
  });

  it("brought none where the picture failed already, waits for a file, or is new to the board, asking for its table: the next thing to do, and no fright", () => {
    expect(runToldOf([failing], [{ ...failing, problem: "Another." }])).toEqual({ moved: new Set(), trouble: false });
    expect(runToldOf([heldBack], [failing])).toEqual({ moved: new Set(), trouble: false });
    expect(runToldOf([{ ...failing, was: figure("1") }], [heldBack]), "failing, greyed").toEqual({ moved: new Set(), trouble: false });
    const waiting: Card = { node: "bars", title: "Bars", waiting: true };
    expect(runToldOf([painted("bars")], [waiting])).toEqual({ moved: new Set(), trouble: false });
    const added: Card = { node: "bars", title: "Bars" };
    expect(runToldOf([added], [failing]), "a picture added").toEqual({ moved: new Set(), trouble: false });
  });
});
