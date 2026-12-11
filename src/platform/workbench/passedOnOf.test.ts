import { describe, expect, it } from "vitest";
import { aKit } from "../blueprint/aKit";
import { parseBlueprint } from "../blueprint/text/parseBlueprint";
import { passedOnOf } from "./passedOnOf";

const of = (text: string) => parseBlueprint(text, aKit).blueprint;
/** The wire just run from Nights into an input of a node. */
const into = (node: string, pin = "table") => ({ from: { node: "n", pin: "table" }, to: { node, pin } });

describe("the output of a step that a wire just run hands what it gives on", () => {
  it("is the step's output of what the wire brings, where nothing reads it yet: a hand running wires press by press runs on from it", () => {
    expect(passedOnOf(of("n = nights\nk = keep table: n"), aKit, into("k"))).toEqual({ node: "k", pin: "table" });
  });

  it("is none where something reads it already, which comes after the step as it is", () => {
    expect(passedOnOf(of("n = nights\nk = keep table: n\nbars table: k"), aKit, into("k"))).toBeNull();
  });

  it("is none of a step that takes the same through another input too, a join, whose other side is what comes next", () => {
    expect(passedOnOf(of("n = nights\nj = join left: n"), aKit, into("j", "left"))).toBeNull();
  });

  it("is none of a picture, of a statistic, or of anything but a step", () => {
    expect(passedOnOf(of("n = nights\nb = bars table: n"), aKit, into("b"))).toBeNull();
    expect(passedOnOf(of("n = nights\nt = trend table: n"), aKit, into("t"))).toBeNull();
  });

  it("is none of a node that is not there, nor of one of a kind there is none of", () => {
    expect(passedOnOf(of("n = nights"), aKit, into("k"))).toBeNull();
    expect(passedOnOf(of("n = nights\nwhat"), aKit, into("what"))).toBeNull();
  });
});
