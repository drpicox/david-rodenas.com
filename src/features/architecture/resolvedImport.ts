import { posix } from "node:path";

/**
 * The file a relative import names, among the files known: itself, with
 * `.ts`, or a folder's index. Anything else — a package, a stylesheet, a
 * virtual module, a file that is not there — is not source.
 */
export function resolvedImport(from: string, specifier: string, known: ReadonlySet<string>): string | undefined {
  if (!specifier.startsWith(".")) return undefined;
  const target = posix.normalize(posix.join(posix.dirname(from), specifier));
  return [`${target}.ts`, target, `${target}/index.ts`].find((candidate) => candidate.endsWith(".ts") && known.has(candidate));
}
