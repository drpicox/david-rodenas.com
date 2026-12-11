// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import type { Literal } from "../../../platform/blueprint/NodeKind";
import { YourTable } from "./YourTable";

const PASTED = { kind: "text", lines: 5, pasted: true } as const;
/** A table shown as the bench shows one, what is written in it told. */
const shown = (value: string, gave: string, written: [Literal | undefined, boolean][] = [], trouble = false) => ({
  name: "Your numbers",
  input: { editor: PASTED, value, options: { style: "dial" as const, label: "", changed: (to: Literal | undefined, done: boolean) => void written.push([to, done]) } },
  gave,
  trouble,
});

describe("a table of the reader's own, on the board", () => {
  it("stands as a dial does: its name over the box it is pasted in, called by it, and what it gave under it, heard with the box", () => {
    const table = new YourTable("mine");
    table.show(shown("year, value\n2021, 3\n2022, 5", "2 years, 2021 to 2022."));
    const box = table.element.querySelector("textarea");
    expect([table.element.className, table.element.dataset["node"], table.element.querySelector(".wb-dial-name")?.textContent]).toEqual(["wb-dial an-table", "mine", "Your numbers"]);
    expect([box?.value, box?.getAttribute("aria-label")]).toEqual(["year, value\n2021, 3\n2022, 5", "Your numbers"]);
    const about = table.element.querySelector(`#${box?.getAttribute("aria-describedby")}`);
    expect([about?.textContent, about?.classList.contains("trouble")]).toEqual(["2 years, 2021 to 2022.", false]);
    expect(table.element.querySelector(".wb-clear")?.getAttribute("aria-label"), "cleared at a press, as the frame clears a pasted table").toBe("Clear Your numbers");
  });

  it("tells what is pasted into it, and says a line that cannot be read as trouble", () => {
    const written: [Literal | undefined, boolean][] = [];
    const table = new YourTable("mine");
    table.show(shown("year, value\n2021, 3", "1 year, 2021.", written));
    const box = table.element.querySelector("textarea");
    if (box) box.value = "year, value\n2021, three";
    box?.dispatchEvent(new Event("change", { bubbles: true }));
    expect(written).toEqual([["year, value\n2021, three", true]]);
    table.show(shown("year, value\n2021, three", "Line 2 cannot be read: three is no number.", written, true));
    expect(table.element.querySelector(".an-table-gave")?.classList.contains("trouble")).toBe(true);
  });

  it("keeps the box a hand is typing in as it is shown again, the keyboard in it", () => {
    const table = new YourTable("mine");
    document.body.replaceChildren(table.element);
    table.show(shown("year, value\n2021, 3", "1 year, 2021."));
    const box = table.element.querySelector("textarea");
    box?.focus();
    table.show(shown("year, value\n2021, 3\n2022, 4", "2 years, 2021 to 2022."));
    expect([table.element.querySelector("textarea"), document.activeElement, table.element.querySelector(".an-table-gave")?.textContent]).toEqual([box, box, "2 years, 2021 to 2022."]);
    document.body.replaceChildren();
  });

  it("is named apart from every other on the page, for its box to be described by what it gave", () => {
    const [one, two] = [new YourTable("a"), new YourTable("b")];
    one.show(shown("x", "1 row."));
    two.show(shown("y", "1 row."));
    expect(one.element.querySelector("textarea")?.getAttribute("aria-describedby")).not.toBe(two.element.querySelector("textarea")?.getAttribute("aria-describedby"));
  });
});
