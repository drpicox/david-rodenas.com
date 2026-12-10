import { describe, expect, it } from "vitest";
import { aKit } from "../blueprint/aKit";
import { evaluateBlueprint } from "../blueprint/evaluateBlueprint";
import { parseBlueprint } from "../blueprint/parseBlueprint";
import { cardsOf } from "./cardsOf";

const TEXT = 'n = nights\nbars "Nights a year" table: n\nbars "Rain" table: n y: rain\nlines';

describe("the pictures of a blueprint's board, one for every node that paints", () => {
  const { blueprint } = parseBlueprint(TEXT, aKit);

  it("are each under its node's title, with what it painted", () => {
    const [nights] = cardsOf(blueprint, aKit, evaluateBlueprint(blueprint, aKit, { read: () => "" }));
    expect(nights).toMatchObject({ node: "bars", title: "Nights a year" });
    expect(nights?.painting?.caption).toBe("nights by year, 5 bars");
  });

  it("say why there is no picture, where a node failed or was not wired", () => {
    const [, rain, lines] = cardsOf(blueprint, aKit, evaluateBlueprint(blueprint, aKit, { read: () => "" }));
    expect(rain).toEqual({ node: "bars-2", title: "Rain", problem: "height: the table has no column rain — it has year, nights" });
    expect(lines).toEqual({ node: "lines", title: "Lines", missing: ["table"] });
  });

  it("wait while the blueprint has not run", () => {
    expect(cardsOf(blueprint, aKit, new Map()).map((card) => card.waiting)).toEqual([true, true, true]);
  });
});

/**
 * A picture held back by a node before it that failed said it was fetching
 * its data, which no file was bringing, for as long as the reader looked: a
 * table pasted into the middle of Your own's said so under its picture. It
 * says now which node failed, and why, however far back along the wires
 * that node stands.
 */
describe("a picture held back by a node before it", () => {
  const ran = (text: string) => {
    const { blueprint } = parseBlueprint(text, aKit);
    return cardsOf(blueprint, aKit, evaluateBlueprint(blueprint, aKit, { read: () => "" }));
  };
  const pasted = (text: string) => `mine = your-data text: "${text.replaceAll("\n", "\\n")}"`;

  it("says which could not run, and why: a table pasted into the middle of the one there names the line where they meet, and never that the picture has no numbers to draw", () => {
    const [card] = ran(`${pasted("year, value\n2021, 3\n2022, 5year\tvalue\n2019\t3\n2020\t5\n2023, 4")}\nbars "Your numbers" table: mine`);
    expect(card).toEqual({ node: "bars", title: "Your numbers", problem: "Held back: Your numbers cannot run — line 3 does not read: 2022, 5year value (3 values, where the first line has 2 names)" });
  });

  it("says so where a range is pasted after another, its first line of names among the rows, and never that the picture has no numbers to draw", () => {
    const [card] = ran(`${pasted("year\tvalue\n2019\t3\n2020\t5\nyear\tvalue\n2021\t4\n2022\t7\n")}\nbars "Your picture" table: mine`);
    expect(card).toEqual({ node: "bars", title: "Your picture", problem: "Held back: Your numbers cannot run — line 4 does not read: year value (the first line's names again)" });
  });

  /** A node that lacks a wire has not failed: there is no why to say of it, and a picture after it is not told it cannot run. */
  it("still waits behind a node that lacks a wire", () => {
    const [card] = ran("some = keep \"Only some years\" column: year is: at-least\nbars table: some");
    expect(card).toEqual({ node: "bars", title: "Bars", waiting: true });
  });

  it("names the node that could not run however far back it stands, by its title", () => {
    const [card] = ran(`${pasted("year, value\n2025")}\nsome = keep "Only some years" table: mine column: year is: at-least\nbars table: some`);
    expect(card?.problem).toBe("Held back: Your numbers cannot run — line 2 does not read: 2025 (1 value, where the first line has 2 names)");
  });

  it("waits while a node before it waits for a file", () => {
    const { blueprint } = parseBlueprint("n = nights\nbars table: n", aKit);
    const evaluation = new Map([
      ["n", { state: "waiting" as const, path: "/data/weather/WU.json" }],
      ["bars", { state: "blocked" as const, by: "n" }],
    ]);
    expect(cardsOf(blueprint, aKit, evaluation)).toEqual([{ node: "bars", title: "Bars", waiting: true }]);
  });
});
