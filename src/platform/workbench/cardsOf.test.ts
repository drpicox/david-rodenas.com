import { describe, expect, it } from "vitest";
import { aKit } from "../blueprint/aKit";
import type { NodeResult } from "../blueprint/Evaluation";
import { evaluateBlueprint } from "../blueprint/run/evaluateBlueprint";
import { parseBlueprint } from "../blueprint/text/parseBlueprint";
import { cardsOf } from "./cardsOf";

const TEXT = 'n = nights\nbars "Nights a year" table: n\nbars "Rain" table: n y: rain\nlines';

describe("the pictures of a blueprint's board, one for every node that paints", () => {
  const { blueprint } = parseBlueprint(TEXT, aKit);

  it("are each under its node's title, with what it painted", () => {
    const [nights] = cardsOf(blueprint, aKit, evaluateBlueprint(blueprint, aKit, { read: () => "" }));
    expect(nights).toMatchObject({ node: "bars", title: "Nights a year" });
    expect(nights?.painting?.caption).toBe("nights by year, 5 bars");
  });

  /** A picture with nothing wired into it said, on the board, to wire a table into it, and at its node's foot, to choose where it reads its table from: two instructions for one thing to do. */
  it("say why there is no picture, where a node failed or was not wired, as its node's foot says it", () => {
    const [, rain, lines] = cardsOf(blueprint, aKit, evaluateBlueprint(blueprint, aKit, { read: () => "" }));
    expect(rain).toEqual({ node: "bars-2", title: "Rain", problem: "height: the table has no column rain — it has year, nights" });
    expect(lines).toEqual({ node: "lines", title: "Lines", problem: "choose where it reads its table from" });
  });

  it("say under a picture the few rows a step before it left out of what it shows, and by which step", () => {
    const { blueprint: kept } = parseBlueprint('n = nights\nsome = keep "From 2001" table: n column: year is: at-least value: 2001\nbars "Nights a year" table: some', aKit);
    expect(cardsOf(kept, aKit, evaluateBlueprint(kept, aKit, { read: () => "" }))[0]).toMatchObject({ title: "Nights a year", leftOut: "2000 left out by From 2001" });
    expect(cardsOf(blueprint, aKit, evaluateBlueprint(blueprint, aKit, { read: () => "" }))[0], "where none were").not.toHaveProperty("leftOut");
  });

  /** What David asked of the blueprints: words that can be put on the blueprint being made, shown where its answers are. */
  /** A filter that kept no hour above 24 left a chart of the hour the evening is at its highest a frame with nothing in it, and the board said nothing of why. */
  it("say of a picture drawn with no rows which step before it left it none, by its title, how many rows it was handed, and whether a reader writes them into it; nothing of one with rows", () => {
    const { blueprint: none } = parseBlueprint('n = nights\nsome = keep "From 3000" table: n column: year is: at-least value: 3000\nbars "Nights a year" table: some', aKit);
    expect(cardsOf(none, aKit, evaluateBlueprint(none, aKit, { read: () => "" }))[0]).toMatchObject({ title: "Nights a year", emptied: { node: "some", title: "From 3000", handed: [5], written: false } });
    const { blueprint: mine } = parseBlueprint('d = your-data text: "year, value"\nbars "Mine" table: d', aKit);
    expect(cardsOf(mine, aKit, evaluateBlueprint(mine, aKit, { read: () => "" }))[0], "where the rows come from").toMatchObject({ emptied: { node: "d", title: "Your numbers", handed: [], written: true } });
    expect(cardsOf(blueprint, aKit, evaluateBlueprint(blueprint, aKit, { read: () => "" }))[0], "with rows").not.toHaveProperty("emptied");
  });

  it("put a note among the pictures, where the blueprint has it, with its words, under the title a reader gave it, if any; a note of no words, or not run yet, says nothing", () => {
    const { blueprint: noted } = parseBlueprint(['n = nights', 'note text: "Turn the station."', 'bars "Nights a year" table: n', "quiet = note", 'titled = note "Read me" text: "Two lines.\\nOf words."'].join("\n"), aKit);
    const cards = cardsOf(noted, aKit, evaluateBlueprint(noted, aKit, { read: () => "" }));
    expect(cards.map((card) => [card.node, card.title, card.note ?? false, card.painting?.words])).toEqual([
      ["note", "", true, "Turn the station."],
      ["bars", "Nights a year", false, undefined],
      ["titled", "Read me", true, "Two lines.\nOf words."],
    ]);
    expect(cardsOf(noted, aKit, new Map()).map((card) => card.node), "before it has run").toEqual(["bars"]);
  });

  /** A note's words can come along a wire, as the rocket's program gives the trip it works out as words: while what they come from cannot answer, a note stands as a picture does, with what it said the last time. */
  it("keep a note whose words come along a wire, while what they come from cannot answer anew, with the words it had", () => {
    const { blueprint: noted } = parseBlueprint('n = nights\ntrip = note text: "To the Moon."', aKit);
    const ran = evaluateBlueprint(noted, aKit, { read: () => "" });
    const was = ran.get("trip");
    if (was?.state !== "done") throw new Error("the note ran");
    const held = new Map<string, NodeResult>([...ran, ["n", { state: "failed", inputs: {}, message: "no file", key: [] }], ["trip", { state: "blocked", by: "n", was }]]);
    expect(cardsOf(noted, aKit, held).map((card) => [card.node, card.was?.words, card.held?.node])).toEqual([["trip", "To the Moon.", "n"]]);
  });

  /** Before the blueprint had run, every picture said it was fetching its data, whether it needed a file or not. */
  it("say nothing while the blueprint has not run: not that a file is on its way, which no one has asked for yet", () => {
    expect(cardsOf(blueprint, aKit, new Map())).toEqual([
      { node: "bars", title: "Nights a year" },
      { node: "bars-2", title: "Rain" },
      { node: "lines", title: "Lines" },
    ]);
  });
});

/**
 * A picture held back by a node before it that failed said it was fetching
 * its data, which no file was bringing, for as long as the reader looked: a
 * table pasted into the middle of Your own's said so under its picture, and
 * Anna's trend, given one year, said so under the number it could not work
 * out. It names now the node that holds it back, however far back along the
 * wires it stands, for the board to say which, and why, and to take a
 * reader there; and it waits only while a file is on its way.
 */
describe("a picture held back by a node before it", () => {
  const ran = (text: string) => {
    const { blueprint } = parseBlueprint(text, aKit);
    return cardsOf(blueprint, aKit, evaluateBlueprint(blueprint, aKit, { read: () => "" }));
  };
  const pasted = (text: string) => `mine = your-data "Your numbers" text: "${text.replaceAll("\n", "\\n")}"`;

  it("names the node that could not run, by its title, and how it stands, so that the board can say why: a table pasted into the middle of the one there, the line where they meet", () => {
    const [card] = ran(`${pasted("year, value\n2021, 3\n2022, 5year\tvalue\n2019\t3\n2020\t5\n2023, 4")}\nbars table: mine`);
    expect(card).toEqual({
      node: "bars",
      title: "Bars",
      held: { node: "mine", title: "Your numbers", kind: "your-data", result: expect.objectContaining({ state: "failed", message: "line 3 does not read: 2022, 5year value (3 values, where the first line has 2 names)" }) },
    });
  });

  it("names it where a range is pasted after another, its first line of names among the rows, for the board to say so, never that the picture has no numbers to draw", () => {
    const [card] = ran(`${pasted("year\tvalue\n2019\t3\n2020\t5\nyear\tvalue\n2021\t4\n2022\t7\n")}\nbars "Your picture" table: mine`);
    expect(card).toEqual({
      node: "bars",
      title: "Your picture",
      held: { node: "mine", title: "Your numbers", kind: "your-data", result: expect.objectContaining({ state: "failed", message: "line 4 does not read: year value (the first line's names again)" }) },
    });
  });

  /** A node that lacks a wire has not failed, but it cannot run either: a picture after it said it was fetching its data, which nothing was. */
  it("is held back by a node that lacks a wire, which it names, for the board to say what it lacks; it never waits for it", () => {
    const [card] = ran('some = keep "Only some years" column: year is: at-least\nbars table: some');
    expect(card).toEqual({ node: "bars", title: "Bars", held: { node: "some", title: "Only some years", kind: "keep", result: { state: "missing", pins: ["table"] } } });
  });

  it("names it however far back it stands, and whatever holds it: one that fails, one with nothing wired into it, one of a kind there is none of", () => {
    expect(ran(`${pasted("year, value\n2025")}\nsome = keep "Only some years" table: mine column: year is: at-least\nbars table: some`)[0]?.held).toMatchObject({ node: "mine", title: "Your numbers", result: { state: "failed" } });
    expect(ran('n = nights\nfit = trend "The slope" table: n y: nights\nreadout "Each decade" value: fit.per-ten\nfit2 = trend\nreadout "Other" value: fit2.per-ten')[1]?.held).toMatchObject({ node: "fit2", title: "Trend", kind: "trend", result: { state: "missing", pins: ["table"] } });
    expect(ran("u = weather\nfit = trend table: u\nreadout value: fit.per-ten")[0]?.held).toEqual({ node: "u", title: "weather", kind: "weather", result: { state: "unknown" } });
  });

  it("waits while a file a node before it needs is on its way, and only then", () => {
    const { blueprint } = parseBlueprint("n = nights\nbars table: n", aKit);
    const evaluation = new Map([
      ["n", { state: "waiting" as const, path: "/data/weather/WU.json" }],
      ["bars", { state: "blocked" as const, by: "n", fetching: "/data/weather/WU.json" }],
    ]);
    expect(cardsOf(blueprint, aKit, evaluation)).toEqual([{ node: "bars", title: "Bars", waiting: true }]);
  });
});

/**
 * A picture the blueprint was being worked out again for blanked, and came
 * back once it could be: the bars of a station gone while the next one's
 * file came, a number gone while a trend could not run. A run that cannot
 * paint it anew keeps the last picture there was, for the board to show as
 * no longer so, beside why.
 */
describe("a picture a run cannot paint anew", () => {
  const blueprint = (from: number) => parseBlueprint(`n = nights from: ${from}\nsome = keep table: n column: year is: at-least value: 2003\nfit = trend table: some y: nights\nreadout "Each decade" value: fit.per-ten\nbars "Nights a year" table: some`, aKit).blueprint;
  const answered = evaluateBlueprint(blueprint(2000), aKit, { read: () => "" });

  it("keeps the last one there was, beside why it cannot be painted now", () => {
    const failing = evaluateBlueprint(blueprint(1999), aKit, { read: () => "" }, answered);
    const [decade, bars] = cardsOf(blueprint(1999), aKit, failing);
    const [before] = cardsOf(blueprint(2000), aKit, answered);
    expect(decade).toMatchObject({ title: "Each decade", was: before?.painting, held: { node: "fit", title: "Trend" } });
    expect(decade).not.toHaveProperty("painting");
    expect(bars).not.toHaveProperty("was");
  });

  it("keeps it while a file is on its way, where it lacks a wire, and where its own node fails", () => {
    const last = answered.get("readout");
    if (last?.state !== "done") throw new Error("the number was not worked out");
    const shown = (result: NodeResult) => cardsOf(blueprint(2000), aKit, new Map([...answered, ["readout", result]]))[0];
    const painting = cardsOf(blueprint(2000), aKit, answered)[0]?.painting;
    expect(painting?.html).toContain(">+20<");
    expect(shown({ state: "waiting", path: "/data/x.json", was: last })).toEqual({ node: "readout", title: "Each decade", was: painting, waiting: true });
    expect(shown({ state: "missing", pins: ["value"], was: last })).toEqual({ node: "readout", title: "Each decade", was: painting, problem: "choose where it reads its value from" });
    expect(shown({ state: "failed", inputs: {}, message: "no", key: [], was: last })).toEqual({ node: "readout", title: "Each decade", was: painting, problem: "no" });
  });
});
