// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import type { BenchSetting } from "../../plugin/Bench";
import { aProgram } from "../../program/aProgram";
import { pageAppsOf } from "./pageAppsOf";

afterEach(() => {
  document.body.replaceChildren();
  window.localStorage.clear();
});

describe("the programs a page makes room for, the blueprint's workbench among them", () => {
  it("are every program a feature brings, by its name, and the workbench, by the name a page gives a blueprint's place", () => {
    expect(Object.keys(pageAppsOf([{ name: "one", programs: [aProgram] }], () => false)).sort()).toEqual(["blueprint", "savings"]);
  });

  /** A place a page gives a blueprint, with its still. */
  const place = () => {
    const host = document.createElement("div");
    host.className = "app";
    host.dataset["app"] = "blueprint";
    host.dataset["source"] = "grown = savings";
    host.innerHTML = "<p>the still</p>";
    document.body.append(host);
    return host;
  };

  it("fill a blueprint's place with the workbench, which can name every node the features bring", () => {
    const host = place();
    const stop = pageAppsOf([{ name: "one", programs: [aProgram] }], () => false)["blueprint"]?.(host, { site: undefined as never });
    expect(host.textContent).not.toContain("the still");
    expect([...host.querySelectorAll(".workbench .wb-node")].map((node) => node.getAttribute("data-node"))).toEqual(["grown"]);
    stop?.();
  });

  it("tell what the reader does at the bench a blueprint opens at, the bench a flag asked for named as it wakes; and switch its flag off as the reader's own choice, where they ask for the canvas instead", () => {
    const told: string[] = [];
    const chosen: [string, boolean][] = [];
    const host = place();
    let handed: BenchSetting | undefined;
    const other = (setting: BenchSetting) => {
      handed = setting;
      return { element: document.createElement("div"), placed() {}, wake() {}, open() {}, ask() {}, stop() {} };
    };
    const stop = pageAppsOf([{ name: "one", programs: [aProgram], benches: { other } }], (flag) => flag === "other", { told: (what) => told.push(what), choose: (flag, on) => chosen.push([flag, on]) })["blueprint"]?.(host, { site: undefined as never });
    expect(told).toEqual(["woke-other"]);
    handed?.instead?.();
    expect([told, chosen, host.querySelectorAll(".workbench .wb-node").length]).toEqual([["woke-other", "canvas", "woke-canvas"], [["other", false]], 1]);
    stop?.();
  });
});
