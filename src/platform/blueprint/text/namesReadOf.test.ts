import { describe, expect, it } from "vitest";
import { namesReadOf } from "./namesReadOf";

describe("the names a text's nodes are read under", () => {
  it("calls a node by the name its line gives it, and one given none after its kind, numbered apart from every name a line gives, wherever it gives it, and from each called so before it", () => {
    expect(namesReadOf([{ kind: "readout" }, { id: "readout", kind: "weather-months" }, { kind: "readout" }, { kind: "bars" }])).toEqual(["readout-2", "readout", "readout-3", "bars"]);
  });

  it("calls a node given no name by another once a line of its kind, given none either, is written above it; never one its line names", () => {
    expect(namesReadOf([{ kind: "bars" }])).toEqual(["bars"]);
    expect(namesReadOf([{ kind: "bars" }, { kind: "bars" }]), "written above it").toEqual(["bars", "bars-2"]);
    expect(namesReadOf([{ kind: "bars" }, { id: "bars", kind: "bars" }]), "named").toEqual(["bars-2", "bars"]);
  });
});
