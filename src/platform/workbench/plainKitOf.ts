import { type Kit, kitOf } from "../blueprint/kitOf";

/**
 * A kit whose kinds and types are called what their own files say to call
 * them for a reader who has never wired anything, where they say it: the
 * same kinds, running the same way under the same names, so that a
 * blueprint's text reads the same; only what a reader is told changes.
 */
export function plainKitOf(kit: Kit): Kit {
  return kitOf(
    [...kit.kinds.values()].map((kind) => (kind.plain ? { ...kind, ...kind.plain } : kind)),
    [...kit.types.values()].map((type) => (type.plain ? { ...type, ...type.plain } : type)),
  );
}
