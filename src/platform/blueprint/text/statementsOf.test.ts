import { describe, expect, it } from "vitest";
import { type Problem, statementsOf } from "./statementsOf";
import { unreadSaid } from "./unreadSaid";

/** What could not be read, by line, as the canvas says it. */
const said = (problems: readonly Problem[]) => problems.map(({ line, unread }) => ({ line, message: unreadSaid(unread) }));

describe("the lines of a blueprint's text, read as the nodes they write", () => {
  it("reads a line as a node: its name, its kind, its title, what is written on it and where it stands, with its line", () => {
    expect(statementsOf('heat = weather-months "Heat at the Fabra" station: D5 @ 40 -120')).toEqual({
      statements: [{ line: 1, id: "heat", kind: "weather-months", title: "Heat at the Fabra", args: [{ name: "station", value: { text: "D5", names: { node: "D5" } } }], at: { x: 40, y: -120 } }],
      problems: [],
    });
  });

  it("counts every line, comments and blank lines among them, and makes a node of none of those", () => {
    const { statements } = statementsOf("# the heat\n\nweather-months # here\r\nreadout");
    expect(statements.map(({ line, kind }) => [line, kind])).toEqual([
      [3, "weather-months"],
      [4, "readout"],
    ]);
  });

  it("reads a value written against its input as one written after it, and a quoted one as one word, its escapes undone", () => {
    const [statement] = statementsOf('bars y:tx about: "a \\"warm\\" one\\nand # no remark"').statements;
    expect(statement?.args).toEqual([
      { name: "y", value: { text: "tx", names: { node: "tx" } } },
      { name: "about", value: { text: 'a "warm" one\nand # no remark' } },
    ]);
  });

  /** A word runs on to a space, or to a quote, which begins another: written against its input, a quoted value is still one. */
  it("reads a quoted value written against its input as one written after it, words and all", () => {
    expect(statementsOf('readout about:"two words" label:"fit"').statements[0]?.args).toEqual([
      { name: "about", value: { text: "two words" } },
      { name: "label", value: { text: "fit" } },
    ]);
  });

  /** Whether it is one is for whoever knows the nodes, what each gives and what each input takes: a name may be words too, as a column is. */
  it("says which node a value would name, and which of its outputs after a dot, where it is written as a name is, and unquoted", () => {
    const [statement] = statementsOf('readout value: fit.per-ten digits: 2 label: "fit" unit: per-ten.').statements;
    expect(statement?.args.map(({ value }) => value.names)).toEqual([{ node: "fit", output: "per-ten" }, undefined, undefined, undefined]);
  });

  it("knows no kind: a line names whatever kind it names, and says what is written on it, whatever that kind takes", () => {
    expect(statementsOf("teleport to: mars").statements).toEqual([{ line: 1, kind: "teleport", args: [{ name: "to", value: { text: "mars", names: { node: "mars" } } }] }]);
  });

  it("says what is wrong with a line it cannot read, on that line, and makes no node of it", () => {
    const { statements, problems } = statementsOf(
      [
        'weather-months "Heat at the Fabra',
        "heat.max = weather-months",
        "weather-months @ 40",
        "weather-months @ 40 120 station: D5",
        "weather-months station:",
        "weather-months D5",
        "= join",
        "heat =",
        '"weather-months" station: D5',
        "weather-months @ 40 north",
        "weather-months @ west 120",
        "heat = weather-months station: D5",
      ].join("\n"),
    );
    expect(said(problems)).toEqual([
      { line: 1, message: "a quote is not closed" },
      { line: 2, message: "heat.max cannot name a node: a name is letters, digits and dashes" },
      { line: 3, message: "@ ends a line with where the node stands: @ 40 120" },
      { line: 4, message: "@ ends a line with where the node stands: @ 40 120" },
      { line: 5, message: "station: has no value" },
      { line: 6, message: "D5 is not an input and its value, as in: station: D5" },
      { line: 7, message: "a line names a kind of node, as in: heat = weather-months station: D5" },
      { line: 8, message: "a line names a kind of node, as in: heat = weather-months station: D5" },
      { line: 9, message: "a line names a kind of node, as in: heat = weather-months station: D5" },
      { line: 10, message: "@ ends a line with where the node stands: @ 40 120" },
      { line: 11, message: "@ ends a line with where the node stands: @ 40 120" },
    ]);
    expect(statements.map(({ line }) => line)).toEqual([12]);
  });

  it("gives a name to one node only: a line that gives it again is said, with the line that gave it and a name to give it instead, and makes no node, while the first keeps it", () => {
    const { statements, problems } = statementsOf("a = weather-months\nb = readout\na = join");
    expect(said(problems)).toEqual([{ line: 3, message: "a is the name of line 1 already: give this one another name, as in: a-2 = join" }]);
    expect(statements.map(({ id, kind }) => [id, kind])).toEqual([
      ["a", "weather-months"],
      ["b", "readout"],
    ]);
  });

  /** As a reader makes another picture of a text a bench names every node in: a line copied, its title changed, and the name copied with it. */
  it("offers, for a name given twice, one no node of the text is read under, given by a line or called so for a line that gives none, and says which line gave it first", () => {
    const { problems } = statementsOf('readout = readout "Each decade"\nreadout "Each year"\nreadout = readout "Each decade, again"\nreadout-3 = bars\nreadout-3 = readout');
    expect(said(problems)).toEqual([
      { line: 3, message: "readout is the name of line 1 already: give this one another name, as in: readout-4 = readout" },
      { line: 5, message: "readout-3 is the name of line 4 already: give this one another name, as in: readout-3-2 = readout" },
    ]);
  });

  it("says whether a line said where its node stands, and leaves it unsaid where it did not", () => {
    const { statements } = statementsOf("weather-months @ 40 -20\nreadout");
    expect(statements.map((statement) => statement.at)).toEqual([{ x: 40, y: -20 }, undefined]);
  });
});
