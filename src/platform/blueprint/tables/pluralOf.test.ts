import { describe, expect, it } from "vitest";
import { pluralOf } from "./pluralOf";

describe("a key of a table said in the plural", () => {
  it("is the word a person says more than one of the site's own keys by: years, months, hours, stations, boxes", () => {
    expect(["year", "month", "season", "hour", "day", "station", "point", "file", "box", "commit"].map(pluralOf)).toEqual(["years", "months", "seasons", "hours", "days", "stations", "points", "files", "boxes", "commits"]);
  });

  it("is said whatever case the column is named in", () => {
    expect(pluralOf("Year")).toBe("years");
  });

  /** A name may be a reader's own, in their own language, where a rule makes no word: any, a year in Catalan, is not anies. */
  it("is nothing for a name of a reader's own, nor for one that says where a row came from or goes to", () => {
    expect([pluralOf("any"), pluralOf("Jahr"), pluralOf("from"), pluralOf("to"), pluralOf("value")]).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });
});
