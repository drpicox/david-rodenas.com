// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { coreNodes } from "../../../platform/blueprint/coreNodes";
import { coreTypes } from "../../../platform/blueprint/coreTypes";
import { dialsOf } from "../../../platform/blueprint/run/dialsOf";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { kitOf } from "../../../platform/blueprint/kitOf";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import type { Table } from "../../../platform/blueprint/Table";
import { BoardView } from "../../../platform/workbench/browser/BoardView";
import { weatherDaysNode } from "../nodes/weatherDaysNode";

const ROOT = join(__dirname, "../../../..");
const read = (path: string) => readFileSync(join(ROOT, "public", path), "utf8");
const nothing = () => {};

/**
 * What a kind of day is, said under the dial that chooses it: the days of a
 * kind say, as they run, what they counted, threshold and all, and the board
 * writes it under the dial and describes the dial's list by it. No import
 * joins the two, and twice they changed together: once for the line to be
 * there at all, and once for it to say the threshold the node counts by,
 * where it had said a torrid night's own 25 °C beside nights of at least 22.
 */
describe("the dial of a kind of day, on the board", () => {
  for (const threshold of [undefined, 22])
    it(`says under it what the days it chose were counted as, ${threshold === undefined ? "at the kind's own threshold" : `with the threshold moved to ${threshold}`}, and its list is described by it`, () => {
      const kit = kitOf([...coreNodes, weatherDaysNode], coreTypes);
      const moved = threshold === undefined ? "" : ` threshold: ${threshold}`;
      const { blueprint } = parseBlueprint(['kind = dial "Kind of day" value: torrid-nights', `days = weather-days station: WU kind: kind${moved}`, 'bars "Days a year" table: days'].join("\n"), kit);
      const evaluation = evaluateBlueprint(blueprint, kit, { read });
      const board = new BoardView({ turn: nothing, find: nothing, trace: nothing, point: nothing, pointHow: nothing, rename: nothing, undo: nothing, redo: nothing });
      board.show(dialsOf(blueprint, kit, read, evaluation), []);
      const about = board.element.querySelector(".wb-dial-about");
      const ran = evaluation.get("days");
      const days = (ran?.state === "done" ? (ran.outputs["table"] as Table) : undefined)?.columns.find((column) => column.name === "days");
      expect(days?.about).toBe(`torrid nights: the daily minimum at least ${threshold ?? 25} °C`);
      expect(`torrid nights: ${about?.textContent ?? ""}`, "the board says what the column of days says").toBe(days?.about);
      const list = board.element.querySelector(".wb-dial select");
      expect(board.element.querySelector(`[id="${list?.getAttribute("aria-describedby") ?? ""}"]`)).toBe(about);
    });
});
