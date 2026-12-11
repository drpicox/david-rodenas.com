import { describe, expect, it } from "vitest";
import { aKit } from "../../platform/blueprint/aKit";
import { parseBlueprint } from "../../platform/blueprint/text/parseBlueprint";
import { sourcesOf } from "./sourcesOf";

const of = (text: string) => parseBlueprint(text, aKit).blueprint;
const said = (text: string, node: string, pin = "table") => sourcesOf(of(text), aKit, { node, pin }).map((source) => source.said);

describe("what an input nothing feeds could read from", () => {
  it("is every module that gives what it takes, in the order the blueprint has them, each by its name", () => {
    expect(said('n = nights "Hot nights"\nk = keep\nm = nights', "k")).toEqual(["Hot nights", "Nights"]);
    expect(sourcesOf(of("n = nights\nk = keep"), aKit, { node: "k", pin: "table" })).toEqual([{ node: "n", pin: "table", said: "Nights" }]);
  });

  it("is never the module itself, nor one that reads from it already, by any road: a circle would never run", () => {
    expect(said("n = nights\nk = keep table: n\ns = sort table: k\nt = top table: s\nbars", "k")).toEqual(["Nights"]);
    expect(said("n = nights\nk = keep table: n\ns = sort table: k\nt = top table: s\nbars", "bars")).toEqual(["Nights", "Keep rows", "Sort", "Top rows"]);
  });

  it("is only what fits: a module that gives several things offers the one that fits, said with it, and one that gives no table offers nothing", () => {
    expect(said("n = nights\nm = summary table: n\nt = trend table: n\nbars", "bars")).toEqual(["Nights", "Sum up · as a table"]);
    expect(said("t = trend\nbars", "bars")).toEqual([]);
  });
});
