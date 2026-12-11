// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { aKit } from "../../blueprint/aKit";
import type { Literal } from "../../blueprint/NodeKind";
import { keepNode } from "../../blueprint/nodes/keepNode";
import { resolvedEditor } from "../../blueprint/run/resolvedEditor";
import { ROW_TESTS } from "../../blueprint/tables/ROW_TESTS";
import { OpenBlueprint } from "../OpenBlueprint";
import { workbenchSaid } from "../said/workbenchSaid";
import { controlFor } from "./controlFor";

/**
 * No bench knows what a filter is. Its kind says what its value can be, on
 * the data it is handed, and what it writes again when one of its inputs is
 * written by hand, in the words of its own tests; the blueprint open writes
 * that and says it, in the phrasebook's sentences, and the controls draw what
 * the editor resolves. Nothing joins the filter to them but the kit, and
 * each has changed with the others twice, so what they agree on is held
 * here, where breaking it fails.
 */
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

/** A blueprint open nowhere in particular, run once. */
async function opened(text: string): Promise<OpenBlueprint> {
  const open = new OpenBlueprint(
    { kit: aKit, files: { read: () => "", listen: () => () => {} }, examples: [{ title: "", slug: "", about: "", text }], own: { get: () => null, set: () => {} }, linkTo: (_, text) => text, copy: async () => {} },
    () => {},
    { positions: false },
  );
  open.wake();
  await settle();
  return open;
}

const valueOf = keepNode.inputs.find((input) => input.name === "value")!;

describe("what a filter and the bench that works on it agree on", () => {
  it("writes again what the filter's kind gives when its column is written by hand, and says it in the phrasebook's sentence and the tests' own words", async () => {
    const open = await opened('t = your-data text: "year, whole\\n2008, yes\\n2007, yes\\n2009, no"\nwhole = keep table: t column: whole is: equals value: yes');
    const ran = open.evaluation.get("whole");
    const refit = keepNode.refit?.("column", { column: "year", is: "equals", value: "yes" }, ran?.state === "done" ? ran.inputs : {});
    open.write("whole", "column", "year", true);
    expect(open.now.nodes.find((node) => node.id === "whole")?.values).toEqual({ column: "year", ...refit?.values });
    expect(open.notice).toBe(workbenchSaid.refit(refit?.was ?? "", refit?.now ?? ""));
    expect([refit?.was, refit?.now]).toEqual([`whole ${ROW_TESTS["equals"]?.label} yes`, `year ${ROW_TESTS["at-least"]?.label} 2007, keeping every row`]);
  });

  it("offers a stretch of a filter's values in the order its test keeps them, so that the rows kept are those between the ends chosen, whichever is chosen first", async () => {
    const open = await opened('t = your-data text: "change\\n5\\n-3\\n0\\n-10\\n12"\nsome = keep table: t column: change is: between');
    const node = open.now.nodes.find((each) => each.id === "some")!;
    const control = controlFor(resolvedEditor(node, valueOf, aKit, () => "", open.evaluation), undefined, {
      style: "inline",
      label: "value",
      changed: (value: Literal | undefined, done: boolean) => open.write("some", "value", value, done),
    });
    const [from, to] = [...control.element.querySelectorAll("select")];
    expect([...(from?.options ?? [])].map((option) => option.textContent)).toEqual(["−10", "−3", "0", "5", "12"]);
    to!.value = "-3";
    to!.dispatchEvent(new Event("change"));
    from!.value = "-10";
    from!.dispatchEvent(new Event("change"));
    await settle();
    expect(open.evaluation.get("some")).toMatchObject({ state: "done", said: "2 of 5 rows" });
  });

  it("says where a filter's numbers run as a clause the phrasebook makes a sentence of, wherever it says it", async () => {
    const open = await opened('t = your-data text: "change\\n5\\n-3\\n0\\n-10\\n12"\nsome = keep table: t column: change is: at-least');
    const hint = resolvedEditor(open.now.nodes.find((each) => each.id === "some")!, valueOf, aKit, () => "", open.evaluation).hint ?? "";
    expect(hint).toBe("from −10 to 12, the values of change here");
    expect(workbenchSaid.canBe("value", hint)).toBe("value: from −10 to 12, the values of change here.");
    expect(workbenchSaid.pin({ name: "value", type: "words", side: "input", hint })).toMatch(/ From −10 to 12, the values of change here\.$/);
  });
});
