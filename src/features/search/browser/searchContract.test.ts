// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { renderDocument } from "../../../platform/page/renderDocument";
import { FilesInBrowser } from "../../../platform/workbench/browser/FilesInBrowser";
import { Workbench } from "../../../platform/workbench/browser/Workbench";
import { mountSearch } from "./mountSearch";
import { searchKeys } from "./searchKeys";
import { searchSite } from "./searchSite";

/**
 * The search opens on / typed anywhere on the page, before anything under it
 * hears the key, and a bench on the page keeps every key pressed on it,
 * whether it answers it or not: its root says it is one, with `data-bench`.
 * No import joins the two, and when they disagreed, / pressed on a blueprint
 * worked full screen opened the search behind it, unseen, and Enter there
 * took the reader off the page — and so did / pressed anywhere while the
 * bench stood over the whole window. This is that agreement, where breaking
 * it fails.
 */
const { press } = searchKeys;
let stop = () => {};

/** The page the build writes, with the search wired as the feature wires it, and a workbench on it. */
function page() {
  const home = searchSite.at("/");
  if (!home) throw new Error("no page at /");
  document.replaceChild(document.adoptNode(new DOMParser().parseFromString(renderDocument(searchSite, home, { origin: "https://example.com" }), "text/html").documentElement), document.documentElement);
  stop = mountSearch(searchSite);
  const workbench = new Workbench({ kit: aKit, files: new FilesInBrowser(async () => ""), examples: [{ title: "Nights", slug: "nights", about: "", text: "n = nights @ 0 0" }], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
  document.querySelector("main")?.append(workbench.element);
  const searching = () => document.querySelector(".site-header .session")?.classList.contains("searching") ?? false;
  return { bench: workbench.element, searching };
}

describe("the search that / opens anywhere, and a bench that keeps the keys pressed on it", () => {
  beforeEach(() => {
    // jsdom lays nothing out, so it has nowhere to scroll to.
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Element.prototype.scrollIntoView ??= () => {};
  });
  afterEach(() => stop());

  it("leaves / pressed on a bench to the bench: on its canvas, on a button inside it, on its bar", () => {
    const { bench, searching } = page();
    for (const where of [bench.querySelector(".wb-canvas"), bench.querySelector(".wb-rename"), bench.querySelector(".wb-bar button"), bench]) {
      if (!where) throw new Error("nothing to press on");
      press("/", where);
      expect(searching(), `/ on ${where.className}`).toBe(false);
      expect(document.activeElement?.closest(".site-header"), `/ on ${where.className}`).toBeNull();
    }
  });

  it("still opens on / typed anywhere else on the page", () => {
    const { searching } = page();
    press("/", document.body);
    expect(searching()).toBe(true);
  });

  it("leaves / alone while a bench stands over the whole window, the search's own key at the end of the prompt under it: the search would open unseen", () => {
    const { bench, searching } = page();
    const key = document.querySelector(".terminal .search-key");
    if (!key) throw new Error("no key at the end of the prompt");
    try {
      document.elementFromPoint = () => bench;
      press("/", document.body);
      expect(searching(), "under the bench").toBe(false);
      document.elementFromPoint = () => key;
      press("/", document.body);
      expect(searching(), "in sight").toBe(true);
    } finally {
      Reflect.deleteProperty(document, "elementFromPoint");
    }
  });
});
