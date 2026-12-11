// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { MapView } from "./MapView";

/** Unfolded, as a hand unfolds it. */
const unfold = (map: MapView) => {
  map.element.open = true;
  map.element.dispatchEvent(new Event("toggle"));
};
/** A blueprint as a page writes one, placing nothing, and its run. */
const ran = (text: string) => {
  const { blueprint } = parseBlueprint(text, aKit);
  return [blueprint, aKit, evaluateBlueprint(blueprint, aKit, { read: () => "" }), () => ""] as const;
};

describe("the blueprint as boxes and wires, folded under the steps", () => {
  it("draws nothing while folded, and once unfolded the blueprint as it now is, laid out, called what it is in the reader's words", () => {
    const map = new MapView("As boxes and connections");
    map.show(...ran("n = nights place: X4\nbars table: n"), "The blueprint as it now is: 2 boxes and 1 connection");
    expect([map.element.querySelector("summary")?.textContent, map.element.querySelector("svg")]).toEqual(["As boxes and connections", null]);
    unfold(map);
    const drawing = map.element.querySelector("svg.bp-diagram");
    expect(drawing?.getAttribute("aria-label")).toBe("The blueprint as it now is: 2 boxes and 1 connection");
    expect(drawing?.textContent).toContain("el Raval");
    const nodes = [...(drawing?.querySelectorAll(".bp-node") ?? [])].map((node) => node.getAttribute("transform"));
    expect(new Set(nodes).size, "each where the other is not, though the text places neither").toBe(2);
  });

  it("draws again while unfolded as the blueprint changes, writing nothing anew where nothing changed", () => {
    const map = new MapView("As boxes and connections");
    unfold(map);
    map.show(...ran("n = nights place: WU"), "one");
    const first = map.element.querySelector("svg");
    map.show(...ran("n = nights place: WU"), "one");
    expect(map.element.querySelector("svg"), "the same drawing").toBe(first);
    map.show(...ran("n = nights place: X4"), "one");
    expect(map.element.querySelector("svg")?.textContent).toContain("el Raval");
  });
});
