import type { Blueprint } from "../../platform/blueprint/Blueprint";
import type { Kit } from "../../platform/blueprint/kitOf";
import { wireRefused } from "../../platform/blueprint/edits/wireRefused";

/** An output an input could read from: the module, which of what it gives, and how that is said. */
export interface Source {
  readonly node: string;
  readonly pin: string;
  readonly said: string;
}

/**
 * What an input nothing feeds could read from, for a hand to choose where
 * no hand writes it, a table: every output of another module that fits it
 * and would close no circle, in the order the blueprint has its modules,
 * which is the order its data flows as the page writes it. Each is said as
 * the input says where it comes from once it does: by its module's name,
 * and which of what it gives, where it gives several.
 */
export function sourcesOf(blueprint: Blueprint, kit: Kit, to: { readonly node: string; readonly pin: string }): readonly Source[] {
  return blueprint.nodes.flatMap((node) => {
    const kind = kit.kinds.get(node.kind);
    const named = node.title ?? kind?.title ?? node.kind;
    const outputs = kind?.outputs ?? [];
    return outputs
      .filter((pin) => wireRefused(blueprint, kit, { from: { node: node.id, pin: pin.name }, to }) === null)
      .map((pin) => ({ node: node.id, pin: pin.name, said: outputs.length > 1 ? `${named} · ${pin.label || pin.name}` : named }));
  });
}
