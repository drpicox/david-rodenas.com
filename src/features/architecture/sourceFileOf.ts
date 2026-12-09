import ts from "typescript";

/**
 * A file as the compiler reads it, alone, with no program around it: read
 * once, it answers every question asked of it after — what it imports,
 * whether only types are in it — which is most of what reading the history
 * costs.
 */
export function sourceFileOf(text: string): ts.SourceFile {
  return ts.createSourceFile("source.ts", text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);
}
