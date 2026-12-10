import { readFileSync } from "node:fs";

/** A file's text, or none, for a file that is not there or not named: a memory that cannot be read is as none. */
export function textOf(file) {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return "";
  }
}
