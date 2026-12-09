/**
 * The file of the source an edit was to, as its path inside `src/` — or none,
 * for anything the notes are not about: a file outside `src/`, a test, a
 * declaration, what is not TypeScript. Both the repository and the file are
 * first taken to where they really are, so that a file edited through a link
 * — the same repository under another name, as a home folder's link to
 * another disk gives it — is the same file, and is not taken for one outside.
 */
export function sourcePathOf(root: string, file: string, real: (path: string) => string): string | null {
  if (!file) return null;
  const src = `${real(root).replace(/\/+$/, "")}/src/`;
  const path = real(file);
  if (!path.startsWith(src)) return null;
  const inside = path.slice(src.length);
  return inside.endsWith(".ts") && !/\.(test|d)\.ts$/.test(inside) ? inside : null;
}
