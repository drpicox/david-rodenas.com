// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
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

  it("fill a blueprint's place with the workbench, which can name every node the features bring", () => {
    const host = document.createElement("div");
    host.className = "app";
    host.dataset["app"] = "blueprint";
    host.dataset["source"] = "grown = savings";
    host.innerHTML = "<p>the still</p>";
    document.body.append(host);
    const stop = pageAppsOf([{ name: "one", programs: [aProgram] }], () => false)["blueprint"]?.(host, { site: undefined as never });
    expect(host.textContent).not.toContain("the still");
    expect([...host.querySelectorAll(".workbench .wb-node")].map((node) => node.getAttribute("data-node"))).toEqual(["grown"]);
    stop?.();
  });
});
