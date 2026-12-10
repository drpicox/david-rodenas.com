import { describe, expect, it } from "vitest";
import type { Blueprint, PlacedNode, Wire } from "../../platform/blueprint/Blueprint";
import { schematicOf } from "./schematicOf";
import { standingOf } from "./standingOf";
import { withRow } from "./withRow";

const node = (id: string): PlacedNode => ({ id, kind: "step", x: 0, y: 0, values: {} });
const wire = (from: string, to: string): Wire => ({ from: { node: from, pin: "table" }, to: { node: to, pin: "table" } });
/** a feeds b and c, b feeds d: a, b and d stand on the first row, c alone on the second. */
const blueprint: Blueprint = { nodes: ["a", "b", "c", "d"].map(node), wires: [wire("a", "b"), wire("a", "c"), wire("b", "d")] };
const laid = (put: ReadonlyMap<string, number> = new Map()) => schematicOf(blueprint, new Map(), put).modules;
const OWN = standingOf(blueprint, new Map());

describe("what a display draws of where its modules stand", () => {
  it("is the same for every module put on the row it would have stood on of itself", () => {
    expect(standingOf(blueprint, new Map(laid().map((module) => [module.id, module.row])))).toBe(OWN);
  });

  it("is the same for a module alone on the last row put on a row past it, or alone on the first put on one before it: a row nothing stands on is closed, so it stands where it stood", () => {
    expect(standingOf(blueprint, withRow(laid(), "c", 2))).toBe(OWN);
    const over = withRow(laid(), "c", -1);
    expect(standingOf(blueprint, over)).not.toBe(OWN);
    expect(standingOf(blueprint, withRow(laid(over), "c", -1))).toBe(standingOf(blueprint, over));
  });

  it("is another for a module drawn on another row, though it changes places with nothing", () => {
    expect(standingOf(blueprint, withRow(laid(), "d", 1))).not.toBe(OWN);
  });

  it("is another for another blueprint laid out the same way", () => {
    expect(standingOf({ ...blueprint, wires: blueprint.wires.slice(0, 2) }, new Map())).not.toBe(OWN);
  });
});
