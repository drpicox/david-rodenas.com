import type { Cell } from "./Table";

/** A number against a number, words against words in the order a dictionary has them. */
const compared = (cell: number | string, value: string) => (typeof cell === "number" ? cell - Number(value) : cell.localeCompare(value));
const held = (cell: Cell | undefined): cell is number | string => cell !== null && cell !== undefined && cell !== "";
const listed = (value: string) => value.split(/[\s,]+/).filter(Boolean);
const same = (cell: number | string, each: string) => (typeof cell === "number" ? cell === Number(each) : cell === each);

/**
 * The tests a row's cell can be put to, each with what it is called, what it
 * asks for, and how it is asked: equal to a value, above it, between two,
 * one of several, holding words, holding anything, holding nothing. Numbers
 * are compared as numbers and words as words; a cell that holds nothing
 * passes only the test for holding nothing. Kept apart from any node,
 * because a table's rows and a graph's files are kept by the same tests.
 */
export const ROW_TESTS: Readonly<
  Record<
    string,
    {
      readonly label: string;
      /** What it is asked with: one value, two — the ends of a stretch — several, some words, or nothing at all. */
      readonly asks: "one" | "two" | "several" | "words" | "nothing";
      test(cell: Cell | undefined, value: string): boolean;
    }
  >
> = {
  equals: { label: "equals", asks: "one", test: (cell, value) => held(cell) && same(cell, value.trim()) },
  differs: { label: "differs from", asks: "one", test: (cell, value) => held(cell) && !same(cell, value.trim()) },
  below: { label: "is below", asks: "one", test: (cell, value) => held(cell) && compared(cell, value) < 0 },
  "at-most": { label: "is at most", asks: "one", test: (cell, value) => held(cell) && compared(cell, value) <= 0 },
  above: { label: "is above", asks: "one", test: (cell, value) => held(cell) && compared(cell, value) > 0 },
  "at-least": { label: "is at least", asks: "one", test: (cell, value) => held(cell) && compared(cell, value) >= 0 },
  between: {
    label: "is between",
    asks: "two",
    // An end not written yet bounds nothing: between 2015 and nothing yet is from 2015 on, not no year at all. Two ends are a stretch whichever is written first: 2021 2017 are the years from 2017 to 2021, as whoever wrote them meant, and not none.
    test: (cell, value) => {
      if (!held(cell)) return false;
      const [one = "", other = ""] = listed(value);
      const from = (end: string) => end === "" || compared(cell, end) >= 0;
      const to = (end: string) => end === "" || compared(cell, end) <= 0;
      return (from(one) && to(other)) || (other !== "" && from(other) && to(one));
    },
  },
  "one-of": { label: "is one of", asks: "several", test: (cell, value) => held(cell) && listed(value).some((each) => same(cell, each)) },
  contains: { label: "contains", asks: "words", test: (cell, value) => held(cell) && String(cell).toLowerCase().includes(value.toLowerCase()) },
  "has-a-value": { label: "has a value", asks: "nothing", test: (cell) => held(cell) },
  "is-empty": { label: "is empty", asks: "nothing", test: (cell) => !held(cell) },
};
