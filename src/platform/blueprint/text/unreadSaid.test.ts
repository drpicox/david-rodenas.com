import { describe, expect, it } from "vitest";
import { type Unread, unreadSaid } from "./unreadSaid";

/** Every way a line of a blueprint's text cannot be read, and how the canvas says it. */
const SAID: readonly (readonly [Unread, string])[] = [
  [{ what: "quote" }, "a quote is not closed"],
  [{ what: "name", text: "heat.max" }, "heat.max cannot name a node: a name is letters, digits and dashes"],
  [{ what: "kind" }, "a line names a kind of node, as in: heat = weather-months station: D5"],
  [{ what: "at" }, "@ ends a line with where the node stands: @ 40 120"],
  [{ what: "input", text: "D5" }, "D5 is not an input and its value, as in: station: D5"],
  [{ what: "empty", input: "station" }, "station: has no value"],
  [{ what: "taken", name: "a", line: 1, instead: "a-2", kind: "join" }, "a is the name of line 1 already: give this one another name, as in: a-2 = join"],
  [{ what: "notTaken", kind: "weather-months", input: "stattion" }, "weather-months takes no stattion"],
  [{ what: "number", input: "value", text: "lots" }, "value takes a number, not lots"],
  [{ what: "flag", input: "weekends", text: "maybe" }, "weekends takes yes or no, not maybe"],
  [{ what: "wire", input: "left", takes: "a table", text: "heat" }, "left takes a table, wired from a node: heat names none"],
];

/** The parts of a blueprint in other words, as a bench may be told them. */
const BOXES = { node: { a: "a box", one: "box" }, input: { a: "a setting" }, wire: { done: "connected", from: "to" } };

describe("a line of a blueprint's text that cannot be read, said", () => {
  it("says what is wrong with it, and what would be right, in the canvas's words, where it names the parts of a blueprint", () => {
    expect(SAID.map(([unread]) => unreadSaid(unread))).toEqual(SAID.map(([, said]) => said));
  });

  /** What the review of the blueprints' words found: under plain words, the text said a line took a table wired from a node. */
  it("says the parts of a blueprint it names in the words it is told, and the rest as it was", () => {
    expect(SAID.map(([unread]) => unreadSaid(unread, BOXES))).toEqual([
      "a quote is not closed",
      "heat.max cannot name a box: a name is letters, digits and dashes",
      "a line names a kind of box, as in: heat = weather-months station: D5",
      "@ ends a line with where the box stands: @ 40 120",
      "D5 is not a setting and its value, as in: station: D5",
      "station: has no value",
      "a is the name of line 1 already: give this one another name, as in: a-2 = join",
      "weather-months takes no stattion",
      "value takes a number, not lots",
      "weekends takes yes or no, not maybe",
      "left takes a table, connected to a box: heat names none",
    ]);
  });
});
