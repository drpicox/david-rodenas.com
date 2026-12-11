import { describe, expect, it } from "vitest";
import { keptRows } from "./keptRows";
import type { Row } from "../Table";

const rows: Row[] = [
  { year: 2007, whole: "yes" },
  { year: 2008, whole: "no" },
  { year: 2009, whole: null },
];
const years = (kept: { readonly rows: readonly Row[] }) => kept.rows.map((row) => row["year"]);

describe("the rows a filter keeps", () => {
  it("are those whose column passes its test, which then asked for something", () => {
    expect(keptRows(rows, "whole", "equals", "yes")).toEqual({ rows: [rows[0]], asked: true });
    expect(keptRows(rows, "whole", "has-a-value", "")).toEqual({ rows: rows.slice(0, 2), asked: true });
    expect(years(keptRows(rows, "whole", "contains", "YE")), "words within it, whatever their case").toEqual([2007]);
  });

  it("are every one, while it asks for a value and none is written, so that a filter not finished yet hides nothing", () => {
    for (const is of ["equals", "at-least", "between", "one-of", "contains"]) expect(keptRows(rows, "year", is, " "), is).toEqual({ rows, asked: false });
    expect(keptRows(rows, "year", "below", undefined).asked).toBe(false);
  });

  it("are, between two values, those from the one end given on, while the other is not", () => {
    expect(years(keptRows(rows, "year", "between", "2008"))).toEqual([2008, 2009]);
    expect(years(keptRows(rows, "year", "between", "2007, 2008"))).toEqual([2007, 2008]);
  });

  it("are, between two values written the higher first, those between them still, as whoever wrote them meant", () => {
    expect(years(keptRows(rows, "year", "between", "2009 2008"))).toEqual([2008, 2009]);
    expect(years(keptRows([{ year: 1, tn: 21.25 }, { year: 2, tn: 21.5 }, { year: 3, tn: -3 }], "tn", "between", "21.5 -10"))).toEqual([1, 2, 3]);
    expect(years(keptRows(rows, "whole", "between", "yes no")), "words, as a dictionary has them").toEqual([2007, 2008]);
  });

  it("are refused, in words that say the tests there are, for a test there is none of", () => {
    expect(() => keptRows(rows, "year", "near", "2008")).toThrow("is: there is no test near: there are equals, differs, below");
  });

  /** Looked up by its name alone, such a name found what every object has, and the filter failed in words no reader could read: test.test is not a function. */
  it("are refused in the same words for a name every object answers to, which is no test either, even while no value is written", () => {
    for (const is of ["toString", "constructor", "__proto__", "hasOwnProperty"]) expect(() => keptRows(rows, "year", is, "2008"), is).toThrow(`is: there is no test ${is}: there are equals, differs, below`);
    expect(() => keptRows(rows, "year", "constructor", "")).toThrow("is: there is no test constructor: there are equals");
  });
});
