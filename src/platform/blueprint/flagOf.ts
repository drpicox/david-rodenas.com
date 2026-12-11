const YES = /^(yes|true|on|1)$/;
const NO = /^(no|false|off|0)$/;

/**
 * Yes or no, as a value says it: yes, true, on and 1 are yes, and no, false,
 * off and 0 no, written as words or handed over as they are; anything else
 * says neither. The text of a blueprint reads an input that takes yes or no
 * so, and says what is wrong with one written as neither; a run, which must
 * hand a node yes or no, takes neither for no, and so does whatever says a
 * yes or no. Read by one rule, a 1 is yes to all of them (DECISIONS.md).
 */
export function flagOf(value: unknown): boolean | undefined {
  if (value === true || value === 1 || (typeof value === "string" && YES.test(value))) return true;
  if (value === false || value === 0 || (typeof value === "string" && NO.test(value))) return false;
  return undefined;
}
