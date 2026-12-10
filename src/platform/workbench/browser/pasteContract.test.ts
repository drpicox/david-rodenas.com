// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Literal } from "../../blueprint/NodeKind";
import { yourDataNode } from "../../blueprint/nodes/yourDataNode";
import { resolvedEditor } from "../../blueprint/resolvedEditor";
import { controlFor } from "./controlFor";

/**
 * Your numbers reads a table pasted as text, and the bench draws its input
 * as the box a table is pasted into only because the node's kind says the
 * table is pasted: nothing else joins the two, and they have changed
 * together twice. What they agree on is held here, where breaking it fails:
 * a line the node names by its number is the line of the box with that
 * number, each line of the box a row however long, the empty ones counted;
 * a paste takes the place of the table there, chosen whole when the box is
 * reached; and a box cleared holds nothing, which the node asks to be given,
 * rather than the table it starts with, read unseen.
 */
const read = () => {
  throw new Error("no files here");
};
const pin = yourDataNode.inputs.find((input) => input.name === "text")!;
const told: [Literal | undefined, boolean][] = [];

/** The box the bench draws for the node's table, from what the node's kind says of it, holding what it is given. */
function boxed(value: string) {
  const editor = resolvedEditor({ id: "mine", kind: "your-data", x: 0, y: 0, values: { text: value } }, pin, aKit, read);
  const control = controlFor(editor, value, {
    style: "inline",
    label: pin.label || pin.name,
    changed: (written, done) => {
      told.push([written, done]);
    },
  });
  document.body.append(control.element);
  const box = control.element.querySelector("textarea")!;
  const clear = [...control.element.querySelectorAll("button")].find((button) => button.textContent === "Clear")!;
  return { box, clear };
}

/** What the node says of a table it cannot read. */
function whyNot(text: Literal | undefined): string {
  try {
    yourDataNode.run({ text }, { read });
    return "";
  } catch (error) {
    return (error as Error).message;
  }
}

afterEach(() => {
  document.body.replaceChildren();
  told.splice(0);
});

describe("what Your numbers and the box its table is pasted into agree on", () => {
  it("names a line by its number in the box, where each line is a row, never wrapped, and an empty one is a line too", () => {
    const { box } = boxed("year, value\n2021, 3\n\n2022, 5year\tvalue with a long name\n2023, 4");
    const [, number] = /^line (\d+) does not read/.exec(whyNot(box.value)) ?? [];
    expect([box.getAttribute("wrap"), box.value.split("\n")[Number(number) - 1]]).toEqual(["off", "2022, 5year\tvalue with a long name"]);
  });

  it("chooses the whole table there when the box is reached, so that a paste takes its place and the node reads the paste alone", () => {
    const { box } = boxed(String(pin.initial));
    box.focus();
    box.setRangeText("year\tvalue\n2019\t3\n2020\t5");
    box.dispatchEvent(new Event("input"));
    expect([whyNot(box.value), told.at(-1)?.[0]]).toEqual(["", "year\tvalue\n2019\t3\n2020\t5"]);
  });

  it("holds nothing once cleared, which the node asks to be given, rather than the table it starts with", () => {
    const { clear } = boxed(String(pin.initial));
    clear.click();
    expect(told).toEqual([["", true]]);
    expect(whyNot(told[0]?.[0])).toBe("paste a table: a first line of names, then a line a row");
  });
});
