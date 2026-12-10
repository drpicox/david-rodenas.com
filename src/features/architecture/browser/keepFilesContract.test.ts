// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { coreNodes } from "../../../platform/blueprint/coreNodes";
import { coreTypes } from "../../../platform/blueprint/coreTypes";
import type { Example } from "../../../platform/blueprint/examplesOf";
import { kitOf } from "../../../platform/blueprint/kitOf";
import type { Literal, NodeKind } from "../../../platform/blueprint/NodeKind";
import { keepNode } from "../../../platform/blueprint/nodes/keepNode";
import { resolvedEditor } from "../../../platform/blueprint/resolvedEditor";
import { controlFor } from "../../../platform/workbench/browser/controlFor";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { Workbench } from "../../../platform/workbench/browser/Workbench";
import { OpenBlueprint } from "../../../platform/workbench/OpenBlueprint";
import { workbenchSaid } from "../../../platform/workbench/workbenchSaid";
import type { History } from "../History";
import type { CodeGraph } from "../nodes/CodeGraph";
import { graphTableOf } from "../nodes/graphTableOf";
import { graphType } from "../nodes/graphType";
import { keepFilesNode } from "../nodes/keepFilesNode";
import { sourceNode } from "../nodes/sourceNode";

/**
 * The filter of a source's files is the frame's filter of a table's rows, put
 * to files: the same tests, a value offered and written again the same way.
 * No bench knows either: each writes, draws and says what the kind gives.
 * Nothing joins the two kinds, nor this one to the bench, and they have
 * changed together twice, so what they agree on is held here, where breaking
 * it fails.
 */
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const change = (parts: Partial<History["changes"][number]>): History["changes"][number] => ({ added: [], removed: [], moved: [], resized: [], retyped: [], changed: [], linked: [], unlinked: [], ...parts });

/** A small source: two files of a frame, and two features that need it, of 10, 20, 30 and 40 lines. */
const history: History = {
  commits: [{ sha: "aaaaaaa1", date: "2026-09-01T10:00:00+02:00", subject: "A frame, and two features that need it" }],
  changes: [
    change({
      added: [
        [1, "platform/a/A.ts", 10, false],
        [2, "platform/a/B.ts", 20, false],
        [3, "features/x/X.ts", 30, false],
        [4, "features/y/Y.ts", 40, false],
      ],
      linked: [
        [2, 1, false],
        [3, 1, false],
        [3, 2, false],
        [4, 1, false],
      ],
    }),
  ],
};
const graph = sourceNode.run({}, { read: (path) => (path === "/data/architecture.json" ? JSON.stringify(history) : "") }).outputs?.["graph"] as CodeGraph;
const theGraph: NodeKind = { name: "the-graph", title: "The graph", role: "source", shelf: "Test", summary: "a small source, made up for a test", inputs: [], outputs: [{ name: "graph", label: "graph", type: "graph" }], run: () => ({ outputs: { graph } }) };
const kit = kitOf([...coreNodes, keepFilesNode, theGraph], [...coreTypes, graphType]);
/** The files needed by one or more: A, by three, and B, by one. */
const NEEDED: Example = { title: "", slug: "", about: "", text: "g = the-graph\nsome = keep-files graph: g column: needed is: at-least value: 1" };
const setting = { kit, examples: [NEEDED], own: { get: () => null, set: () => {} }, linkTo: (_: Example, text: string) => text, copy: async () => {} };
const asked = (kind: NodeKind, name: string) => kind.inputs.find((input) => input.name === name);

describe("what the filter of files, the filter of rows and the bench agree on", () => {
  it("asks what the filter of rows asks, by the same tests, its value offered from the column's own values, and is written again the same way when given another column", () => {
    expect(asked(keepFilesNode, "is")?.editor).toEqual(asked(keepNode, "is")?.editor);
    expect(asked(keepFilesNode, "value")?.editor).toEqual({ ...(asked(keepNode, "value")?.editor as object), of: "graph" });
    const before = { column: "needed", is: "at-least", value: "1" };
    const ofFiles = keepFilesNode.refit?.("column", { ...before, column: "lines" }, { graph, ...before });
    expect(ofFiles).toEqual(keepNode.refit?.("column", { ...before, column: "lines" }, { table: graphTableOf(graph), ...before }));
    expect(ofFiles?.values).toEqual({ is: "at-least", value: "10" });
  });

  it("keeps every file, at the canvas, once given another column, and the line says what it asked before in the phrasebook's sentence", async () => {
    const workbench = new Workbench({ ...setting, files: new FilesInBrowser(async () => "") });
    document.body.replaceChildren(workbench.element);
    workbench.wake();
    await settle();
    const node = (what: string) => workbench.element.querySelector<HTMLSelectElement>(`.wb-node[data-node="some"] ${what}`);
    expect(node(".wb-foot")?.textContent).toBe("2 of 4 files");
    const column = node('select[aria-label="column"]')!;
    column.value = "lines";
    column.dispatchEvent(new Event("change"));
    const refit = keepFilesNode.refit?.("column", { column: "lines", is: "at-least", value: "1" }, { graph, column: "needed", is: "at-least", value: "1" });
    expect(workbench.element.querySelector(".wb-status")?.textContent).toBe(workbenchSaid.refit(refit?.was ?? "", refit?.now ?? ""));
    await settle();
    expect(node(".wb-foot")?.textContent).toBe("4 of 4 files");
    workbench.element.remove();
  });

  it("offers its value from the column's own numbers, in order, and keeps the files the value chosen there asks for", async () => {
    const open = new OpenBlueprint({ ...setting, files: { read: () => "", listen: () => () => {} } }, () => {}, { positions: false });
    open.wake();
    await settle();
    const control = controlFor(resolvedEditor(open.now.nodes.find((each) => each.id === "some")!, asked(keepFilesNode, "value")!, kit, () => "", open.evaluation), "1", {
      style: "inline",
      label: "value",
      changed: (value: Literal | undefined, done: boolean) => open.write("some", "value", value, done),
    });
    const list = control.element.matches("select") ? (control.element as HTMLSelectElement) : control.element.querySelector("select")!;
    expect([...list.options].map((option) => option.textContent)).toEqual(["0", "1", "3"]);
    list.value = "3";
    list.dispatchEvent(new Event("change"));
    await settle();
    expect(open.evaluation.get("some")).toMatchObject({ state: "done", said: "1 of 4 files" });
  });
});
