// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { NextRowView } from "./NextRowView";

const OFFERS = [
  { label: "Bars of nights, year by year", kind: "Bars" },
  { label: "Trend of nights", kind: "Trend" },
];

describe("the row under the canvas of what could come next", () => {
  it("says, while no one node is chosen, that choosing one offers what could come after it", () => {
    const row = new NextRowView(() => {});
    row.show(null, []);
    expect(row.element.textContent).toBe("Next:choose a node, and what could come after it is offered here.");
  });

  it("offers what could come after the node chosen, each a button that takes it, and says so when nothing could", () => {
    const taken: [string, string][] = [];
    const row = new NextRowView((chosen, label) => taken.push([chosen, label]));
    row.show({ id: "n", title: "Nights" }, OFFERS);
    const buttons = [...row.element.querySelectorAll("button")];
    expect(buttons.map((button) => [button.textContent, button.title])).toEqual([
      ["Bars of nights, year by year", "Add it, wired from what is chosen: Bars"],
      ["Trend of nights", "Add it, wired from what is chosen: Trend"],
    ]);
    buttons[1]?.click();
    expect(taken).toEqual([["n", "Trend of nights"]]);
    row.show({ id: "r", title: "Each decade" }, []);
    expect(row.element.textContent).toBe("Next:nothing is offered after Each decade.");
  });

  it("is built again only when what it offers changed, so a button is never pulled from under a hand", () => {
    const row = new NextRowView(() => {});
    row.show({ id: "n", title: "Nights" }, OFFERS);
    const first = row.element.querySelector("button");
    row.show({ id: "n", title: "Nights" }, [...OFFERS]);
    expect(row.element.querySelector("button")).toBe(first);
  });
});
