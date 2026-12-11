import { uniqueName } from "../uniqueName";

/**
 * The names the nodes of a text are read under, in the order it writes
 * them: the one each line gives its node, every one kept for that line's
 * node first, wherever the line is; and, for a line that gives none, its
 * kind's, numbered apart from every name given and every one called so
 * before it. So a line written above another of its kind, given no name,
 * calls the one under it by another, unless that one's line names it.
 * Reading a text and writing one that reads back as the blueprint it was
 * written from agree on it here.
 */
export function namesReadOf(lines: readonly { readonly id?: string; readonly kind: string }[]): string[] {
  const taken = new Set(lines.flatMap((line) => (line.id === undefined ? [] : [line.id])));
  return lines.map((line) => {
    if (line.id !== undefined) return line.id;
    const id = uniqueName(line.kind, taken);
    taken.add(id);
    return id;
  });
}
