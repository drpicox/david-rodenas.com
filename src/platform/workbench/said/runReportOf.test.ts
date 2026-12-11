import { describe, expect, it } from "vitest";
import type { Card } from "../cardsOf";
import { runReportOf } from "./runReportOf";
import { workbenchSaid } from "./workbenchSaid";

const number = (said: string, unit = "days a decade"): Card["painting"] => ({ html: `<b>${said}</b>`, figure: { said, unit } });
const bars = (html: string): Card["painting"] => ({ html, caption: "days by year" });
/** The board of Nights that do not cool, at Badalona, before el Raval is chosen; and after. */
const BEFORE: readonly Card[] = [
  { node: "bars", title: "Days a year", painting: bars("<svg>Badalona</svg>") },
  { node: "readout", title: "Each decade", painting: number("+5.65") },
];
const AFTER: readonly Card[] = [
  { node: "bars", title: "Days a year", painting: bars("<svg>el Raval</svg>") },
  { node: "readout", title: "Each decade", painting: number("+16.53") },
];
const TURNED = { said: "Station set to el Raval", how: "done" } as const;
const report = (before: readonly Card[], after: readonly Card[], changed: readonly string[], edit: Parameters<typeof runReportOf>[0] = TURNED, ran = true) =>
  runReportOf(edit, before, after, new Set(changed), ran, workbenchSaid);

describe("what the last edit did, said under the dials", () => {
  /** Pere's second task, from the study of the blueprints: el Raval chosen, the number it gives was further down the board, out of sight. */
  it("says what was done, then each figure it changed, as it is now and as it was, then the pictures drawn again; and that Undo takes it back", () => {
    expect(report(BEFORE, AFTER, ["station", "days", "bars", "readout"])).toEqual({
      edit: "Station set to el Raval",
      done: "Station set to el Raval.",
      answers: "Each decade: +16.53 days a decade, was +5.65. Days a year redrawn.",
      back: "undo",
      changed: new Set(["station", "days", "bars", "readout"]),
      was: new Map([["readout", "+5.65"]]),
    });
  });

  /** Marked where they stand, and a figure with what it was under it: what was done and what it changed, seen where it changed it too. */
  it("keeps which nodes it changed, and what each figure it changed showed before, where it showed another number", () => {
    const worded: readonly Card[] = [BEFORE[0]!, { node: "readout", title: "Each decade", painting: { ...number("+5.65")!, words: "Mine." } }];
    expect(report(BEFORE, worded, ["readout"]).was, "the same number").toEqual(new Map());
    const fetched: readonly Card[] = [BEFORE[0]!, { node: "readout", title: "Each decade", waiting: true }];
    expect(report(fetched, AFTER, ["readout"]).was, "none before").toEqual(new Map());
    const greyed: readonly Card[] = [BEFORE[0]!, { node: "readout", title: "Each decade", was: number("+5.65"), problem: "only one year" }];
    expect(report(greyed, AFTER, ["readout"]).was, "the one kept greyed").toEqual(new Map([["readout", "+5.65"]]));
  });

  it("says Undo took it back, and that Redo does it again; or that Redo did it again, and Undo takes it back", () => {
    const undone = report(AFTER, BEFORE, ["readout", "bars"], { said: "Station set to el Raval", how: "undone" });
    expect([undone.done, undone.answers, undone.back]).toEqual(["Undone: Station set to el Raval.", "Each decade: +5.65 days a decade, was +16.53. Days a year redrawn.", "redo"]);
    const redone = report(BEFORE, AFTER, ["readout", "bars"], { said: "Station set to el Raval", how: "redone" });
    expect([redone.done, redone.back]).toEqual(["Done again: Station set to el Raval.", "undo"]);
    expect(report(BEFORE, AFTER, [], { said: "", how: "undone" }).done, "a step with no words").toBe("Undone.");
  });

  it("names only what changed, in the order of the board, figures first: a picture run again that draws what it drew is not named", () => {
    const more: readonly Card[] = [{ node: "map", title: "The heat map", painting: bars("<svg>same</svg>") }, ...BEFORE];
    const after: readonly Card[] = [more[0]!, { ...AFTER[0]!, title: "Days a year" }, AFTER[1]!];
    expect(report(more, after, ["bars", "readout"]).answers).toBe("Each decade: +16.53 days a decade, was +5.65. Days a year redrawn.");
  });

  it("says what can no longer be worked out, which says why where it stands; and pictures by how many, where there are more than three", () => {
    const held: readonly Card[] = [
      { node: "bars", title: "Days a year", painting: BEFORE[0]!.painting },
      { node: "readout", title: "Each decade", was: BEFORE[1]!.painting, held: { node: "trend", title: "Trend", kind: "trend", result: undefined } },
    ];
    expect(report(BEFORE, held, ["trend", "readout"]).answers).toBe("Each decade cannot be worked out now.");
    const many = (html: string) => ["a", "b", "c", "d"].map((node): Card => ({ node, title: node.toUpperCase(), painting: bars(html) }));
    expect(report(many("<svg/>"), many("<svg>2</svg>"), ["a", "b", "c", "d"]).answers).toBe("4 pictures redrawn.");
    expect(report(many("<svg/>"), many("<svg>2</svg>"), ["a", "b", "c"]).answers).toBe("A, B and C redrawn.");
  });

  /**
   * A picture that has never been drawn, saying only why it could not be —
   * as Anna's Each decade did, its trend given a single year — is what a
   * reader turns a dial to mend, and once the edit draws it, it is named.
   */
  it("names a picture that was never drawn, and only said why not, once the edit draws it", () => {
    const why: readonly Card[] = [
      { node: "bars", title: "Days a year", problem: "no station is called XX" },
      { node: "readout", title: "Each decade", held: { node: "trend", title: "Trend", kind: "trend", result: undefined } },
    ];
    expect(report(why, AFTER, ["bars", "readout"]).answers).toBe("Each decade: +16.53 days a decade. Days a year redrawn.");
  });

  it("says a figure as it is now, with no was, where it showed none before, or showed the same number", () => {
    const fetched: readonly Card[] = [BEFORE[0]!, { node: "readout", title: "Each decade", waiting: true }];
    expect(report(fetched, AFTER, ["readout"]).answers).toBe("Each decade: +16.53 days a decade.");
    const worded: readonly Card[] = [BEFORE[0]!, { node: "readout", title: "Each decade", painting: { ...number("+5.65")!, words: "Mine." } }];
    expect(report(BEFORE, worded, ["readout"]).answers).toBe("Each decade: +5.65 days a decade.");
  });

  it("says a file is on its way while one is, and nothing yet of what did not change", () => {
    const waiting: readonly Card[] = [{ ...AFTER[0]!, painting: undefined, was: BEFORE[0]!.painting, waiting: true }, { ...BEFORE[1]!, painting: undefined, was: BEFORE[1]!.painting, waiting: true }];
    expect(report(BEFORE, waiting, ["station"]).answers).toBe("Fetching its data…");
  });

  it("says no picture changed where the edit ran something and none did, in the words of the board; and nothing where it ran nothing", () => {
    expect(report(BEFORE, BEFORE, ["station"]).answers).toBe("No picture on the board changed.");
    expect(runReportOf(TURNED, BEFORE, BEFORE, new Set(["station"]), true, workbenchSaid.in(PLAIN)).answers).toBe("No picture among the answers changed.");
    expect(report(BEFORE, BEFORE, [], { said: "Days a year moved", how: "done" }, false)).toEqual({ edit: "Days a year moved", done: "Days a year moved.", answers: "", back: "undo", changed: new Set(), was: new Map() });
  });

  it("names no note whose words the edit changed: what was done says them", () => {
    const noted = (words: string): readonly Card[] => [...BEFORE, { node: "note", title: "Read me", note: true, painting: { html: "", words } }];
    expect(report(noted("Before."), noted("After."), ["note"], { said: "Read me: After.", how: "done" }).answers).toBe("");
  });

  it("names no picture new to the board, which what was done names, and does not say then that none changed", () => {
    const added: readonly Card[] = [...BEFORE, { node: "lines", title: "Lines" }];
    expect(report([...BEFORE, { node: "lines", title: "Lines" }], [...BEFORE, { node: "lines", title: "Lines", painting: bars("<svg/>") }], ["lines"], { said: "Lines added", how: "done" }).answers).toBe("");
    expect(report(added, added, ["lines"], { said: "Lines added", how: "done" }).answers).toBe("");
  });
});

/** The board's words, as the plain ones call it: the answers. */
const PLAIN = {
  node: { a: "a box", one: "box", many: "boxes" },
  input: { a: "a setting", one: "setting", many: "settings" },
  output: { a: "an answer", one: "answer", many: "answers" },
  pin: { a: "a dot", one: "dot", many: "dots" },
  wire: { a: "a connection", one: "connection", many: "connections", verb: "connect", done: "connected", from: "to", into: "to", outOf: "from" },
  dial: { a: "a setting", one: "setting", many: "settings", verb: "set", does: "sets", done: "set" },
  canvas: { one: "drawing", the: "the drawing", on: "in the drawing" },
  board: { one: "answers", the: "the answers", on: "among the answers" },
};
