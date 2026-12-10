import { describe, expect, it } from "vitest";
import { kitOf } from "../blueprint/kitOf";
import type { NodeKind } from "../blueprint/NodeKind";
import type { PinType } from "../blueprint/PinType";
import { plainKitOf } from "./plainKitOf";

const bars: NodeKind = { name: "bars", title: "Bars", role: "paint", shelf: "Paint", summary: "A bar a row.", plain: { title: "Bar chart" }, inputs: [], outputs: [], run: () => ({ outputs: {} }) };
const dial: NodeKind = { name: "dial", title: "Dial", role: "dial", shelf: "Dials", summary: "Turned on the board.", plain: { title: "Setting", shelf: "Settings", summary: "Set by hand." }, inputs: [], outputs: [], run: () => ({ outputs: {} }) };
const sort: NodeKind = { name: "sort", title: "Sort", role: "step", shelf: "Tables", summary: "In order.", inputs: [], outputs: [], run: () => ({ outputs: {} }) };
const value: PinType = { name: "value", label: "a dial's value", plain: { label: "a setting's value" }, colour: "--bp-value", describe: String };
const table: PinType = { name: "table", label: "a table", colour: "--bp-table", describe: String };

describe("a kit said plainly", () => {
  const kit = kitOf([bars, dial, sort], [value, table]);
  const plain = plainKitOf(kit);

  it("calls each kind, and each type, what its own file says to call it for a reader who has never wired anything", () => {
    expect(plain.kinds.get("bars")).toMatchObject({ title: "Bar chart", shelf: "Paint", summary: "A bar a row." });
    expect(plain.kinds.get("dial")).toMatchObject({ title: "Setting", shelf: "Settings", summary: "Set by hand." });
    expect(plain.types.get("value")?.label).toBe("a setting's value");
  });

  it("leaves what says nothing plainer as it is, and every kind under its own name, running as it runs", () => {
    expect(plain.kinds.get("sort")).toBe(sort);
    expect(plain.types.get("table")).toBe(table);
    expect([...plain.kinds.keys()]).toEqual([...kit.kinds.keys()]);
    expect(plain.kinds.get("bars")?.run).toBe(bars.run);
  });
});
