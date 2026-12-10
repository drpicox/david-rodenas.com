import { greenTreesOf } from "../../src/features/architecture/greenTreesOf.ts";
import { jsonOf } from "./jsonOf.mjs";
import { textOf } from "./textOf.mjs";

/** What the checks remember: the trees found green, each on the commit it was checked on, and the last tree found red, with the commit it was checked on and what was red. */
export function rememberedOf(places) {
  const red = jsonOf(places.red);
  return { green: greenTreesOf(textOf(places.green)), red: ["on", "tree", "red"].every((key) => typeof red?.[key] === "string") ? red : undefined };
}
