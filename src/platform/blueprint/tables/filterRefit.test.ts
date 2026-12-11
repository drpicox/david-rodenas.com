import { describe, expect, it } from "vitest";
import { filterRefit } from "./filterRefit";
import { pickColumn } from "./pickColumn";
import type { Table } from "../Table";

const months: Table = {
  columns: [
    { name: "year", kind: "number", key: true },
    { name: "whole", kind: "text" },
    { name: "tn", kind: "number" },
  ],
  rows: [
    { year: 2008, whole: "yes", tn: 21.5 },
    { year: 2007, whole: "yes", tn: null },
    { year: 2009, whole: "no", tn: 19.25 },
  ],
};
const pick = (name: string | undefined) => pickColumn(months, name, "column");
const asked = { column: "whole", is: "equals", value: "yes" };
/** The filter's column given anew by hand, after it ran asking what it is handed. */
const givenColumn = (column: string, handed: Record<string, string> = asked) => filterRefit(months, "column", { ...handed, column }, handed, pick);
/** The filter's test given anew by hand, after it ran asking what it is handed: its value is the one written on it, unless a wire brings it. */
const givenTest = (is: string, handed: Record<string, string>, written: Record<string, string | undefined> = handed) => filterRefit(months, "is", { ...written, is }, handed, pick);

describe("a filter's test and value, written again for a column chosen anew", () => {
  it("ask for at least the lowest of a column of numbers, written as the text of a blueprint writes it, and not as a picture rounds it", () => {
    expect(givenColumn("year")).toEqual({ values: { is: "at-least", value: "2007" }, was: "whole equals yes", now: "year is at least 2007, keeping every row" });
    expect(givenColumn("tn")?.values).toEqual({ is: "at-least", value: "19.25" });
  });

  it("ask, of a column of words, that it have a value, and rub out the one it asked for", () => {
    expect(givenColumn("whole", { column: "year", is: "between", value: "2008 2009" })).toEqual({ values: { is: "has-a-value", value: undefined }, was: "year is between 2008 and 2009", now: "whole has a value, keeping every row" });
  });

  it("say what was asked as the filter reads it: a stretch with one end given is from that end on, and several values are every one of them", () => {
    expect(givenColumn("whole", { column: "year", is: "between", value: "2008" })?.was).toBe("year is from 2008 on");
    expect(givenColumn("whole", { column: "year", is: "between", value: "2008, 2009" })?.was).toBe("year is between 2008 and 2009");
    expect(givenColumn("whole", { column: "year", is: "one-of", value: "2007 2008 2009" })?.was).toBe("year is one of 2007 2008 2009");
  });

  it("say that the rows kept are those with a value of the column, where some have none: a row with nothing in it passes no test that asks for something", () => {
    expect(givenColumn("tn")?.now).toBe("tn is at least 19.25, keeping every row with a value of tn");
  });

  it("are left as they are where the filter asked nothing yet, or nothing of the column's values, or the column is the one it had", () => {
    expect(givenColumn("year", { ...asked, value: "" })).toBeUndefined();
    expect(givenColumn("year", { ...asked, is: "is-empty" })).toBeUndefined();
    expect(givenColumn("whole")).toBeUndefined();
    expect(filterRefit(months, "column", { column: "year", is: "equals", value: "2007" }, { is: "equals", value: "2007" }, pick), "left to the filter, it had the first column").toBeUndefined();
  });

  it("are left as they are for a column the table has not got, which the filter will say", () => {
    expect(givenColumn("rain")).toBeUndefined();
  });

  it("are left as they are where the filter's test is one there is none of, which the filter will say, a name every object answers to among them", () => {
    for (const is of ["near", "toString", "constructor"]) expect(givenColumn("year", { ...asked, is }), is).toBeUndefined();
  });
});

describe("a filter's value, written again for a test chosen anew", () => {
  const fromTheFirst = { column: "year", is: "at-least", value: "2007" };

  it("is rubbed out where the new test keeps no row with it, so that the filter keeps every row until a value is chosen, and why is said", () => {
    expect(givenTest("below", fromTheFirst)).toEqual({ values: { value: undefined }, was: "year is at least 2007", now: "keeping every row until a value is chosen, as no row's year is below 2007" });
    expect(givenTest("at-least", { column: "year", is: "between", value: "2008 2009" })?.now, "two ends, where one is asked for").toBe("keeping every row until a value is chosen, as no row's year is at least 2008 2009");
  });

  it("is left as it is where the new test keeps some row with it, or asks for no value, or for words, which a number holds too", () => {
    expect(givenTest("at-most", fromTheFirst)).toBeUndefined();
    expect(givenTest("equals", fromTheFirst)).toBeUndefined();
    expect(givenTest("has-a-value", fromTheFirst)).toBeUndefined();
    expect(givenTest("contains", fromTheFirst)).toBeUndefined();
    expect(givenTest("one-of", { column: "year", is: "between", value: "2008 2009" })).toBeUndefined();
  });

  it("is left as it is where none is written on the filter: one a wire brings is held by whatever sends it", () => {
    expect(givenTest("below", fromTheFirst, { column: "year", value: undefined })).toBeUndefined();
    expect(givenTest("below", fromTheFirst, { column: "year", value: " " })).toBeUndefined();
  });

  it("is left as it is for a column the table has not got, a test there is none of, or a table with no rows", () => {
    expect(givenTest("below", { ...fromTheFirst, column: "rain" })).toBeUndefined();
    expect(givenTest("near", fromTheFirst)).toBeUndefined();
    expect(givenTest("toString", fromTheFirst), "a name every object answers to").toBeUndefined();
    expect(filterRefit({ ...months, rows: [] }, "is", { ...fromTheFirst, is: "below" }, fromTheFirst, pick)).toBeUndefined();
  });

  it("is left as it is where another input is written: the value itself, which the hand chose", () => {
    expect(filterRefit(months, "value", { ...fromTheFirst, value: "3000" }, fromTheFirst, pick)).toBeUndefined();
  });
});
