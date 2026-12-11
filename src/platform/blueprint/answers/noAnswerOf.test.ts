import { describe, expect, it } from "vitest";
import { aKit } from "../aKit";
import { noAnswerOf } from "./noAnswerOf";
import { parseBlueprint } from "../text/parseBlueprint";

const of = (text: string) => [...noAnswerOf(parseBlueprint(text, aKit).blueprint, aKit)];

describe("the nodes of a blueprint that change no answer", () => {
  /** The filter the readers who tried the blueprints added beside a table, which kept its rows where no one looked. */
  it("are those on the way to no picture of the board, while there is one: a filter set beside the table a picture reads, a statistic after it, a dial that turns nothing", () => {
    expect(of('n = nights\nbars table: n\nkeep table: n\nsummary table: keep\nlone = dial value: 3\nnote text: "a remark"')).toEqual(["keep", "summary", "lone"]);
  });

  it("are none where every node is on the way to a picture, nor where nothing paints, as every node would be; a note answers nothing, and is not asked to", () => {
    expect(of("place = dial value: X4\nn = nights place: place\nkeep table: n\nbars table: keep")).toEqual([]);
    expect(of('n = nights\nkeep table: n\nnote text: "a remark"')).toEqual([]);
  });
});
