// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { workbenchSaid } from "../said/workbenchSaid";
import { NextRowView } from "./NextRowView";

const OFFERS = [
  { label: "Bars of nights, year by year", kind: "Bars" },
  { label: "Trend of nights", kind: "Trend" },
];

/** What the row says of what could come next, apart from anything else it holds. */
const nextSaid = (row: NextRowView) => row.element.querySelector(".wb-next")?.textContent;

describe("the row under the canvas of what could come next", () => {
  it("says, while no one node is chosen, that choosing one offers what could come after it", () => {
    const row = new NextRowView(() => {});
    row.show(null, []);
    expect(nextSaid(row)).toBe("Next:choose a node, and what could come after it is offered here.");
  });

  it("offers what could come after the node chosen, each a button that takes it, and says so when nothing could", () => {
    const taken: [string, string][] = [];
    const row = new NextRowView((chosen, label) => taken.push([chosen, label]));
    row.show({ id: "n", title: "Nights" }, OFFERS);
    const buttons = [...row.element.querySelectorAll<HTMLButtonElement>(".wb-next button")];
    expect(buttons.map((button) => [button.textContent, button.title])).toEqual([
      ["Bars of nights, year by year", "Add it, wired from what is chosen: Bars"],
      ["Trend of nights", "Add it, wired from what is chosen: Trend"],
    ]);
    buttons[1]?.click();
    expect(taken).toEqual([["n", "Trend of nights"]]);
    row.show({ id: "r", title: "Each decade" }, []);
    expect(nextSaid(row)).toBe("Next:nothing is offered after Each decade.");
  });

  /** The review of New found the row saying nothing is offered after a source whose file was still on its way: nothing is offered yet, and the rest is coming. */
  it("says of a node whose data is on its way that what could come after it is offered once it has come, not that nothing is", () => {
    const row = new NextRowView(() => {});
    row.show({ id: "f", title: "Days of a kind", coming: "Days of a kind" }, []);
    expect(nextSaid(row)).toBe("Next:offered once Days of a kind's data has come.");
    row.show({ id: "k", title: "Only the whole years", coming: "Days of a kind" }, []);
    expect(nextSaid(row), "of a node after the one whose data it is").toBe("Next:offered once Days of a kind's data has come.");
    row.show({ id: "f", title: "Days of a kind" }, OFFERS);
    expect([...row.element.querySelectorAll(".wb-next button")].map((button) => button.textContent), "once it has come").toEqual(OFFERS.map((offer) => offer.label));
  });

  it("is built again only when what it offers changed, so a button is never pulled from under a hand", () => {
    const row = new NextRowView(() => {});
    row.show({ id: "n", title: "Nights" }, OFFERS);
    const first = row.element.querySelector(".wb-next button");
    row.show({ id: "n", title: "Nights" }, [...OFFERS]);
    expect(row.element.querySelector(".wb-next button")).toBe(first);
  });

  /**
   * A phone has no Delete key: the node chosen alone is taken out by a
   * button, and renamed by one. The review of the Take out that stood over
   * the node found a finger's reach around it, on the node above, taking the
   * chosen one out, and ✎'s reach renaming it: under the canvas they stand
   * over nothing, and nothing is pressed there meaning something else.
   * Where they are not offered — under fingers in the page, which scroll the
   * page there — the bench says so.
   */
  it("offers Rename and Take out for the node chosen, named by its title, where the bench offers them, apart from what could come next: pressed, each asks it of that node", () => {
    const asked: string[] = [];
    const row = new NextRowView(() => {}, workbenchSaid, { rename: (chosen) => asked.push(`rename ${chosen}`), takeOut: (chosen) => asked.push(`take out ${chosen}`) });
    const buttons = () => [...row.element.querySelectorAll<HTMLButtonElement>("button.wb-rename-it, button.wb-take-out")];
    const offered = () => buttons().flatMap((button) => (button.hidden ? [] : [[button.textContent, button.getAttribute("aria-label"), button.title]]));
    expect(offered(), "before it is told what is chosen").toEqual([]);
    row.show(null, [], true);
    expect(offered(), "nothing chosen").toEqual([]);
    row.show({ id: "n", title: "Nights" }, OFFERS);
    expect(offered(), "not offered by the bench").toEqual([]);
    row.show({ id: "n", title: "Nights" }, OFFERS, true);
    expect(offered()).toEqual([
      ["Rename", "Rename Nights", workbenchSaid.nodes.renameItTitle],
      ["Take out", "Take out Nights", workbenchSaid.nodes.takeOutTitle],
    ]);
    expect(buttons().some((button) => row.element.querySelector(".wb-next")?.contains(button)), "not among what could come next").toBe(false);
    for (const button of buttons()) button.click();
    row.show({ id: "r", title: "Each decade" }, [], true);
    for (const button of buttons()) button.click();
    expect(asked).toEqual(["rename n", "take out n", "rename r", "take out r"]);
  });
});
