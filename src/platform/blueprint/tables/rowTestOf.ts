import { ROW_TESTS, type RowTest } from "./ROW_TESTS";

/**
 * The test a filter's name for it means, however the name came — written in
 * the text, chosen at a bench, handed by a dial — or none, where there is no
 * test of that name. A name every object answers to, toString or
 * constructor, is none either: looked up by its name alone, it found what
 * every object has, which is no test.
 */
export function rowTestOf(name: unknown): (typeof ROW_TESTS)[RowTest] | undefined {
  const named = String(name);
  return Object.hasOwn(ROW_TESTS, named) ? ROW_TESTS[named as RowTest] : undefined;
}
