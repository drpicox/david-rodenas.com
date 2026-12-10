import { readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";

/**
 * What the hooks read and write in `.git`: a file's text, or its JSON, or
 * nothing when it is not there or cannot be read — a memory that cannot be
 * read is as none — and a file written whole.
 */

/** A file's text, or none, for a file that is not there or not named. */
export function textOf(file) {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return "";
  }
}

/** A file's JSON, or nothing, for a file that is not there or does not read. */
export function jsonOf(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
}

/** A file written whole: under a name of this run's first, then put in the old one's place, so a hook running beside this one never reads half of it. */
export function writeWhole(file, text) {
  const part = `${file}.${process.pid}.part`;
  try {
    writeFileSync(part, text);
    renameSync(part, file);
  } finally {
    rmSync(part, { force: true });
  }
}
