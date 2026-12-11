import type { Blueprint, PinRef } from "../Blueprint";
import { holdsWords } from "./holdsWords";
import type { Kit } from "../kitOf";
import { namesReadOf } from "./namesReadOf";
import type { Literal } from "../NodeKind";

const BARE = /^[^\s"#@=:]+$/;
const NUMERIC = /^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i;

const quoted = (text: string) => `"${text.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")}"`;

/**
 * Which nodes a text names: those a wire comes from, as a page writes them,
 * the rest called after their kind as they are read; those, and each other
 * that would be read back under another name, so that the text reads back
 * with every name it had; or every node, so that a line written among them,
 * given no name, renames none.
 */
export type Names = "wired" | "kept" | "all";

/**
 * The nodes a text names, as asked. Where every name is to be kept, the text
 * is read as it would be (`namesReadOf`) and the first node read back under
 * another name is named, until none is: naming one changes what those after
 * it are read as, and may leave them as they are.
 */
function namedIn(blueprint: Blueprint, names: Names): ReadonlySet<string> {
  if (names === "all") return new Set(blueprint.nodes.map((node) => node.id));
  const named = new Set(blueprint.wires.map((wire) => wire.from.node));
  if (names === "wired") return named;
  for (;;) {
    const read = namesReadOf(blueprint.nodes.map((node) => (named.has(node.id) ? node : { kind: node.kind })));
    const misread = blueprint.nodes.find((node, at) => read[at] !== node.id);
    if (!misread) return named;
    named.add(misread.id);
  }
}

/**
 * A blueprint as text, the way `parseBlueprint` reads it: one node a line,
 * named where a wire comes from it, or more, as asked (`Names`), each input
 * written or wired in the order its kind has them, and where it stands
 * unless that is not wanted — text a person writes on a page leaves it to
 * the tidying.
 */
export function printBlueprint(blueprint: Blueprint, kit: Kit, { positions = true, names = "wired" }: { readonly positions?: boolean; readonly names?: Names } = {}): string {
  const ids = new Set(blueprint.nodes.map((node) => node.id));
  const named = namedIn(blueprint, names);
  const kindOfId = new Map(blueprint.nodes.map((node) => [node.id, kit.kinds.get(node.kind)]));
  // Into an input that names a column, or holds words of its own, a bare name is read as those words: the wire names its output.
  const reference = ({ node, pin }: PinRef, inWords: boolean) => (kindOfId.get(node)?.outputs[0]?.name === pin && !inWords ? node : `${node}.${pin}`);
  // A word is written bare unless it would be read back as something else: a wire, a number, an input's name, a comment.
  const literal = (value: Literal, type: string | undefined): string => {
    if (typeof value === "boolean") return value ? "yes" : "no";
    if (typeof value === "number") return String(value);
    const ambiguous = !BARE.test(value) || ids.has(value) || ids.has(value.split(".")[0] ?? "") || (type !== "text" && NUMERIC.test(value));
    return ambiguous ? quoted(value) : value;
  };

  return blueprint.nodes
    .map((node) => {
      const kind = kit.kinds.get(node.kind);
      const into = new Map(blueprint.wires.filter((wire) => wire.to.node === node.id).map((wire) => [wire.to.pin, wire.from]));
      const pins = kind ? kind.inputs.map((pin) => pin.name) : [...new Set([...Object.keys(node.values), ...into.keys()])];
      const typeOf = new Map(kind?.inputs.map((pin) => [pin.name, pin.type]));
      const words = new Set(kind?.inputs.filter(holdsWords).map((pin) => pin.name));
      const written = pins.flatMap((pin) => {
        const from = into.get(pin);
        if (from) return [`${pin}: ${reference(from, words.has(pin))}`];
        const value = node.values[pin];
        return value === undefined ? [] : [`${pin}: ${literal(value, typeOf.get(pin))}`];
      });
      return [
        named.has(node.id) ? `${node.id} =` : "",
        node.kind,
        node.title !== undefined ? quoted(node.title) : "",
        ...written,
        positions ? `@ ${Math.round(node.x)} ${Math.round(node.y)}` : "",
      ]
        .filter(Boolean)
        .join(" ");
    })
    .join("\n");
}
