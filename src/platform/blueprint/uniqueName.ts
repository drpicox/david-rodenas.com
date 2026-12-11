/**
 * A name nobody has yet: the one wanted, where it is free, or else it with a
 * number, from 2 on, the first that is free — bars, bars-2, bars-3. A node
 * the text does not name, a node a bench puts in, a column a join brings
 * beside one of the same name, a blueprint a reader begins: each is called
 * what it is, and told apart from what was there before it, by what is put
 * between its name and its number.
 */
export function uniqueName(wanted: string, taken: ReadonlySet<string>, between = "-"): string {
  let name = wanted;
  for (let count = 2; taken.has(name); count += 1) name = `${wanted}${between}${count}`;
  return name;
}
