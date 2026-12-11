import type { Blueprint } from "../../platform/blueprint/Blueprint";

/**
 * The nodes of a blueprint in the order its data flows, each after every
 * node a wire brings it something from, and otherwise in the order its text
 * writes them: of all those whose feeds have been read, the first the text
 * writes comes next. Read as a list, a blueprint is read in that order, and
 * a text already written so, as most are, is read as it stands; the first
 * example's bars, written before the trend whose line they draw, are read
 * after it. Nodes caught in a circle of wires, which no order can place,
 * come last, as the text has them, with whatever waits on them.
 *
 * The run orders the nodes too, but takes whichever comes first to be
 * ready: any order that keeps the flow runs the same, while a reader is
 * best served by the one the text was written in.
 */
export function flowOrderOf(blueprint: Blueprint): readonly string[] {
  const there = new Set(blueprint.nodes.map((node) => node.id));
  const feeds = new Map<string, Set<string>>();
  for (const { from, to } of blueprint.wires) if (there.has(from.node)) feeds.set(to.node, (feeds.get(to.node) ?? new Set()).add(from.node));
  const read = new Set<string>();
  const ready = () => blueprint.nodes.find((node) => !read.has(node.id) && [...(feeds.get(node.id) ?? [])].every((feed) => read.has(feed)));
  for (let next = ready(); next !== undefined; next = ready()) read.add(next.id);
  return [...read, ...blueprint.nodes.filter((node) => !read.has(node.id)).map((node) => node.id)];
}
