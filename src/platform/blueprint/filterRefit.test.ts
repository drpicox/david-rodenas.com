import { describe, expect, it } from "vitest";
import { filterRefit } from "./filterRefit";
import { pickColumn } from "./pickColumn";
import type { Table } from "./Table";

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

describe("a filter's test and value, written again for a column chosen anew", () => {
  it("ask for at least the lowest of a column of numbers, written as the text of a blueprint writes it, and not as a picture rounds it", () => {
    expect(filterRefit(months, asked, "year", pick)).toEqual({ values: { is: "at-least", value: "2007" }, was: "whole equals yes", now: "keeps every row: year is at least 2007" });
    expect(filterRefit(months, asked, "tn", pick)?.values).toEqual({ is: "at-least", value: "19.25" });
  });

  it("ask, of a column of words, that it have a value, and rub out the one it asked for", () => {
    expect(filterRefit(months, { column: "year", is: "between", value: "2008 2009" }, "whole", pick)).toEqual({ values: { is: "has-a-value", value: undefined }, was: "year is between 2008 and 2009", now: "keeps every row: whole has a value" });
  });

  it("say that the rows kept are those with a value of the column, where some have none: a row with nothing in it passes no test that asks for something", () => {
    expect(filterRefit(months, asked, "tn", pick)?.now).toBe("keeps every row with a value of tn: tn is at least 19.25");
  });

  it("are left as they are where the filter asked nothing yet, or nothing of the column's values, or the column is the one it had", () => {
    expect(filterRefit(months, { ...asked, value: "" }, "year", pick)).toBeUndefined();
    expect(filterRefit(months, { ...asked, is: "is-empty" }, "year", pick)).toBeUndefined();
    expect(filterRefit(months, asked, "whole", pick)).toBeUndefined();
    expect(filterRefit(months, { is: "equals", value: "2007" }, "year", pick), "left to the filter, it had the first column").toBeUndefined();
  });

  it("are left as they are for a column the table has not got, which the filter will say", () => {
    expect(filterRefit(months, asked, "rain", pick)).toBeUndefined();
  });
});
