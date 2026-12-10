import { renameSync, rmSync, writeFileSync } from "node:fs";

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
