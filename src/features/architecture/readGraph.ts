import { type Import, importsOf } from "./importsOf";
import { onlyTypes } from "./onlyTypes";
import { resolvedImport } from "./resolvedImport";
import type { Dependency, SourceGraph } from "./SourceGraph";
import { sourceFileOf } from "./sourceFileOf";

export interface Source {
  /** Relative to `src/`. */
  readonly path: string;
  readonly text: string;
}

/** What reading one text found: what is needed of it to draw it, whatever its name. */
export interface Reading {
  readonly lines: number;
  readonly typesOnly: boolean;
  readonly imports: readonly Import[];
}

/** A text read by the compiler once, for both questions asked of it. */
function readingOf(text: string): Reading {
  const file = sourceFileOf(text);
  return { lines: text.split("\n").length, typesOnly: onlyTypes(file), imports: importsOf(file) };
}

/**
 * The source as a graph: a module for each file, an arrow for each file it
 * needs. Two imports from the same file are one arrow, and it needs only a
 * type if neither needs a value.
 *
 * Whoever reads many versions of the source hands in where to keep what each
 * text was found to hold, and a text met again — the same file at another
 * commit, or under another name — is not read again: a history of two hundred
 * commits holds a hundred thousand files, but only a couple of thousand
 * texts. The keeping is the caller's, so it lasts as long as the reading does.
 */
export function readGraph(sources: readonly Source[], readings = new Map<string, Reading>()): SourceGraph {
  const read = (text: string): Reading => {
    const kept = readings.get(text);
    if (kept) return kept;
    const reading = readingOf(text);
    readings.set(text, reading);
    return reading;
  };
  const known = new Set(sources.map((source) => source.path));
  const modules = sources.map((source) => {
    const { lines, typesOnly } = read(source.text);
    return { path: source.path, lines, test: source.path.endsWith(".test.ts"), typesOnly };
  });
  const dependencies: Dependency[] = [];
  for (const source of sources) {
    const arrows = new Map<string, boolean>();
    for (const { specifier, typeOnly } of read(source.text).imports) {
      const to = resolvedImport(source.path, specifier, known);
      if (to === undefined || to === source.path) continue;
      arrows.set(to, (arrows.get(to) ?? true) && typeOnly);
    }
    for (const [to, typeOnly] of arrows) dependencies.push({ from: source.path, to, typeOnly });
  }
  return { modules, dependencies };
}
