import { readFileSync } from "node:fs";

/** A file's JSON, or nothing, for a file that is not there or does not read: a memory that cannot be read is as none. */
export function jsonOf(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
}
